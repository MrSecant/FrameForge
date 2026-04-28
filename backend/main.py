"""
Video Generation API Backend
Models:
  - cogvideox-5b        : CogVideoX 5B I2V
  - cogvideox-1.5-5b    : CogVideoX 1.5-5B I2V
  - ltx-13b-distilled   : LTX-Video 13B distilled (diffusers format)
  - wan-480p            : Wan2.1 I2V 14B 480P
  - wan-720p            : Wan2.1 I2V 14B 720P
"""

import os
import sys
import uuid
import time
import logging
import threading
from pathlib import Path
import io

import torch
from fastapi import FastAPI, File, Form, UploadFile, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import JSONResponse
from PIL import Image

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Video Generation API", version="2.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ── Output directories ────────────────────────────────────────────────────────
OUTPUT_DIR = Path("outputs")
UPLOAD_DIR = Path("uploads")
OUTPUT_DIR.mkdir(exist_ok=True)
UPLOAD_DIR.mkdir(exist_ok=True)
app.mount("/outputs", StaticFiles(directory="outputs"), name="outputs")
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")

# ── Checkpoint paths  ← EDIT CKPT_BASE to match your server ──────────────────
CKPT_BASE = "/home/zyh/workspace/video-gen/ckpt"

CKPT = {
    "cogvideox-5b":      os.path.join(CKPT_BASE, "CogVideoX", "CogVideoX-5b-I2V"),
    "cogvideox-1.5-5b":  os.path.join(CKPT_BASE, "CogVideoX", "CogVideoX1.5-5b-I2V"),
    "ltx-13b-distilled": os.path.join(CKPT_BASE, "LTX-Video", "LTX-Video-0.9.8-13B-distilled"),
    "wan-480p":          os.path.join(CKPT_BASE, "Wan2.1",    "Wan2.1-I2V-14B-480P"),
    "wan-720p":          os.path.join(CKPT_BASE, "Wan2.1",    "Wan2.1-I2V-14B-720P"),
}

# ── Wan2.1 multi-GPU config  ← EDIT to match your setup ──────────────────────
WAN_NUM_GPUS     = 4          # number of GPUs to use
WAN_ULYSSES      = 4          # ulysses_size — must equal nproc_per_node
                               # and divide num_heads (40 for 14B)
WAN_RING         = 1          # ring_size, keep 1 when using Ulysses
WAN_CUDA_DEVICES = "0,1,2,3"  # ← EDIT: skip GPU 4 (used by others)
                               # e.g. "0,1,2,3,5,6,7" to skip GPU 4

# In-memory job store
jobs: dict = {}
running_threads: dict = {}


# ─────────────────────────────────────────────────────────────────────────────
# 1. CogVideoX  —  5B and 1.5-5B
#    Repo: https://github.com/zai-org/CogVideo
# ─────────────────────────────────────────────────────────────────────────────

def run_cogvideox_i2v(
    image_path: str,
    prompt: str,
    output_path: str,
    model_variant: str = "cogvideox-5b",
    num_frames: int = 49,
    num_inference_steps: int = 50,
    guidance_scale: float = 6.0,
    fps: int = 8,
    seed: int = 42,
):
    """
    CogVideoX Image-to-Video inference.
    Pipeline: CogVideoXImageToVideoPipeline (diffusers)
    Variants:
        cogvideox-5b      num_frames<=49  fps=8   res=720x480
        cogvideox-1.5-5b  num_frames<=81  fps=16  res=1360x768
    """
    from diffusers import CogVideoXImageToVideoPipeline
    from diffusers.utils import export_to_video

    ckpt_path = CKPT[model_variant]
    if not os.path.isdir(ckpt_path):
        raise FileNotFoundError(f"[CogVideoX] Checkpoint not found: {ckpt_path}")

    logger.info(f"[CogVideoX] Loading {model_variant} from {ckpt_path}")
    pipe = CogVideoXImageToVideoPipeline.from_pretrained(
        ckpt_path,
        torch_dtype=torch.bfloat16,
    )
    pipe.vae.enable_slicing()
    pipe.vae.enable_tiling()
    pipe.to("cuda")

    image = Image.open(image_path).convert("RGB")
    if model_variant == "cogvideox-1.5-5b":
        image = image.resize((1360, 768))

    logger.info(f"[CogVideoX] Generating — prompt: {prompt!r}  frames: {num_frames}")
    generator = torch.Generator().manual_seed(seed)
    result = pipe(
        prompt=prompt,
        image=image,
        num_videos_per_prompt=1,
        num_inference_steps=num_inference_steps,
        num_frames=num_frames,
        guidance_scale=guidance_scale,
        generator=generator,
    )

    export_to_video(result.frames[0], output_path, fps=fps)
    logger.info(f"[CogVideoX] Saved → {output_path}")
    return output_path


# ─────────────────────────────────────────────────────────────────────────────
# 2. LTX-Video  —  diffusers format, loaded directly
#    Repo: https://github.com/Lightricks/LTX-Video
# ─────────────────────────────────────────────────────────────────────────────

def run_ltx_video_i2v(
    image_path: str,
    prompt: str,
    output_path: str,
    model_variant: str = "ltx-13b-distilled",
    num_frames: int = 121,
    num_inference_steps: int = 40,
    guidance_scale: float = 3.0,
    height: int = 480,
    width: int = 704,
    fps: int = 24,
    seed: int = 42,
):
    """
    LTX-Video Image-to-Video inference via Diffusers.
    Pipeline: LTXImageToVideoPipeline
    Constraints:
        num_frames: (N-1) % 8 == 0
        height/width: divisible by 32
    """
    from diffusers import LTXImageToVideoPipeline
    from diffusers.utils import export_to_video

    ckpt_path = CKPT[model_variant]
    if not os.path.isdir(ckpt_path):
        raise FileNotFoundError(f"[LTX-Video] Checkpoint not found: {ckpt_path}")

    if (num_frames - 1) % 8 != 0:
        num_frames = ((num_frames - 1) // 8) * 8 + 1
        logger.warning(f"[LTX-Video] num_frames adjusted to {num_frames}")
    height = (height // 32) * 32
    width  = (width  // 32) * 32

    logger.info(f"[LTX-Video] Loading {model_variant} from {ckpt_path}")
    pipe = LTXImageToVideoPipeline.from_pretrained(
        ckpt_path,
        torch_dtype=torch.bfloat16,
    )
    pipe.to("cuda" if torch.cuda.is_available() else "cpu")

    image = Image.open(image_path).convert("RGB")

    logger.info(f"[LTX-Video] Generating — prompt: {prompt!r}  {width}x{height}  {num_frames} frames")
    generator = torch.Generator(
        device="cuda" if torch.cuda.is_available() else "cpu"
    ).manual_seed(seed)

    result = pipe(
        image=image,
        prompt=prompt,
        negative_prompt="worst quality, inconsistent motion, blurry, jittery, distorted",
        width=width,
        height=height,
        num_frames=num_frames,
        num_inference_steps=num_inference_steps,
        guidance_scale=guidance_scale,
        generator=generator,
    )

    export_to_video(result.frames[0], output_path, fps=fps)
    logger.info(f"[LTX-Video] Saved → {output_path}")
    return output_path


# ─────────────────────────────────────────────────────────────────────────────
# 3. Wan2.1  —  480P and 720P
#    Repo: https://github.com/Wan-Video/Wan2.1
#    Method: official generate.py + torchrun multi-GPU (FSDP + xDiT USP)
#
#    Setup (run once):
#        cd backend
#        git clone https://github.com/Wan-Video/Wan2.1.git
#        cd Wan2.1 && pip install -r requirements.txt && cd ..
#        pip install "xfuser>=0.4.1"
#
#    Equivalent CLI (per README):
#        torchrun --nproc_per_node=8 generate.py --task i2v-14B \
#            --size 1280*720 --ckpt_dir ./Wan2.1-I2V-14B-720P \
#            --dit_fsdp --t5_fsdp --ulysses_size 8 \
#            --image IMAGE --prompt PROMPT --save_file output.mp4
# ─────────────────────────────────────────────────────────────────────────────

def run_wan21_i2v(
    image_path: str,
    prompt: str,
    output_path: str,
    model_variant: str = "wan-480p",
    num_frames: int = 81,
    num_inference_steps: int = 40,
    guidance_scale: float = 5.0,
    fps: int = 16,
    seed: int = 42,
):
    """
    Wan2.1 Image-to-Video via official generate.py + torchrun.
    Uses original checkpoint format (not -Diffusers suffix).
    Variants:
        wan-480p  size=832*480   ckpt: Wan2.1-I2V-14B-480P
        wan-720p  size=1280*720  ckpt: Wan2.1-I2V-14B-720P
    """
    import subprocess
    import tempfile
    import shutil
    import glob

    wan_repo = os.path.join(os.path.dirname(os.path.abspath(__file__)), "Wan2.1")
    if not os.path.isdir(wan_repo):
        raise RuntimeError(
            "[Wan2.1] Repo not found. Run:\n"
            "  cd backend\n"
            "  git clone https://github.com/Wan-Video/Wan2.1.git\n"
            "  cd Wan2.1 && pip install -r requirements.txt && cd ..\n"
            "  pip install 'xfuser>=0.4.1'"
        )

    ckpt_path = CKPT[model_variant]
    if not os.path.isdir(ckpt_path):
        raise FileNotFoundError(f"[Wan2.1] Checkpoint not found: {ckpt_path}")

    size = "1280*720" if model_variant == "wan-720p" else "832*480"

    with tempfile.TemporaryDirectory() as tmpdir:
        save_file = os.path.join(tmpdir, "output.mp4")

        if WAN_NUM_GPUS > 1:
            cmd = [
                "torchrun",
                f"--nproc_per_node={WAN_NUM_GPUS}",
                os.path.join(wan_repo, "generate.py"),
                "--task",               "i2v-14B",
                "--size",               size,
                "--ckpt_dir",           ckpt_path,
                "--image",              os.path.abspath(image_path),
                "--prompt",             prompt,
                "--sample_steps",       str(num_inference_steps),
                "--sample_guide_scale", str(guidance_scale),
                "--base_seed",          str(seed),
                "--frame_num",          str(num_frames),
                "--dit_fsdp",
                "--t5_fsdp",
                "--ulysses_size",       str(WAN_ULYSSES),
                "--ring_size",          str(WAN_RING),
                "--save_file",          save_file,
            ]
        else:
            # Single-GPU fallback
            cmd = [
                sys.executable,
                os.path.join(wan_repo, "generate.py"),
                "--task",               "i2v-14B",
                "--size",               size,
                "--ckpt_dir",           ckpt_path,
                "--image",              os.path.abspath(image_path),
                "--prompt",             prompt,
                "--sample_steps",       str(num_inference_steps),
                "--sample_guide_scale", str(guidance_scale),
                "--base_seed",          str(seed),
                "--frame_num",          str(num_frames),
                "--offload_model",      "True",
                "--save_file",          save_file,
            ]

        logger.info(
            f"[Wan2.1] {'Multi' if WAN_NUM_GPUS > 1 else 'Single'}-GPU"
            f" ({WAN_NUM_GPUS} GPUs)  {model_variant}  size={size}"
            f"  steps={num_inference_steps}  frames={num_frames}"
        )
        # Set CUDA_VISIBLE_DEVICES to skip GPUs occupied by others
        env = os.environ.copy()
        env["CUDA_VISIBLE_DEVICES"] = WAN_CUDA_DEVICES
        subprocess.run(cmd, cwd=wan_repo, check=True, env=env)

        # Find output file
        candidates = [
            save_file,
            *sorted(glob.glob(os.path.join(tmpdir, "*.mp4"))),
            *sorted(glob.glob(os.path.join(wan_repo, "i2v_*.mp4"))),
        ]
        src = next((f for f in candidates if os.path.isfile(f)), None)
        if src is None:
            raise RuntimeError("[Wan2.1] Output .mp4 not found after generation.")

        shutil.move(src, output_path)

    logger.info(f"[Wan2.1] Saved → {output_path}")
    return output_path


# ─────────────────────────────────────────────────────────────────────────────
# Model registry
# ─────────────────────────────────────────────────────────────────────────────

MODEL_REGISTRY = {
    "cogvideox-5b": {
        "fn": run_cogvideox_i2v,
        "defaults": dict(
            model_variant="cogvideox-5b",
            num_frames=49, num_inference_steps=50,
            guidance_scale=6.0, fps=8,
        ),
    },
    "cogvideox-1.5-5b": {
        "fn": run_cogvideox_i2v,
        "defaults": dict(
            model_variant="cogvideox-1.5-5b",
            num_frames=81, num_inference_steps=50,
            guidance_scale=6.0, fps=16,
        ),
    },
    "ltx-13b-distilled": {
        "fn": run_ltx_video_i2v,
        "defaults": dict(
            model_variant="ltx-13b-distilled",
            num_frames=121, num_inference_steps=40,
            guidance_scale=3.0, height=480, width=704, fps=24,
        ),
    },
    "wan-480p": {
        "fn": run_wan21_i2v,
        "defaults": dict(
            model_variant="wan-480p",
            num_frames=81, num_inference_steps=40,
            guidance_scale=5.0, fps=16,
        ),
    },
    "wan-720p": {
        "fn": run_wan21_i2v,
        "defaults": dict(
            model_variant="wan-720p",
            num_frames=81, num_inference_steps=40,
            guidance_scale=5.0, fps=16,
        ),
    },
}


# ─────────────────────────────────────────────────────────────────────────────
# Background job runner  —  thread-based so jobs can be cancelled
# ─────────────────────────────────────────────────────────────────────────────

def process_video_job(job_id: str, model: str, image_path: str, prompt: str, params: dict):
    jobs[job_id]["status"] = "processing"
    jobs[job_id]["started_at"] = time.time()
    output_filename = f"{job_id}.mp4"
    output_path = str(OUTPUT_DIR / output_filename)

    try:
        entry = MODEL_REGISTRY[model]
        kwargs = {**entry["defaults"], **params}
        entry["fn"](image_path=image_path, prompt=prompt, output_path=output_path, **kwargs)

        if jobs.get(job_id, {}).get("status") == "cancelled":
            logger.info(f"Job {job_id} was cancelled")
            return

        jobs[job_id]["status"] = "completed"
        jobs[job_id]["output_url"] = f"/outputs/{output_filename}"
        jobs[job_id]["completed_at"] = time.time()
        duration = jobs[job_id]["completed_at"] - jobs[job_id]["started_at"]
        jobs[job_id]["duration_seconds"] = round(duration, 1)
        logger.info(f"Job {job_id} completed in {duration:.1f}s")
    except Exception as e:
        if jobs.get(job_id, {}).get("status") == "cancelled":
            logger.info(f"Job {job_id} cancelled during execution")
            return
        logger.error(f"Job {job_id} failed: {e}", exc_info=True)
        jobs[job_id]["status"] = "failed"
        jobs[job_id]["error"] = str(e)
        jobs[job_id]["completed_at"] = time.time()
    finally:
        running_threads.pop(job_id, None)


# ─────────────────────────────────────────────────────────────────────────────
# API Routes
# ─────────────────────────────────────────────────────────────────────────────

@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "cuda_available": torch.cuda.is_available(),
        "device": torch.cuda.get_device_name(0) if torch.cuda.is_available() else "cpu",
        "models": list(MODEL_REGISTRY.keys()),
    }


@app.post("/api/generate")
async def generate_video(
    image: UploadFile = File(...),
    prompt: str = Form(...),
    model: str = Form(...),
    num_inference_steps: int = Form(50),
    seed: int = Form(42),
):
    if model not in MODEL_REGISTRY:
        raise HTTPException(
            400,
            f"Unknown model '{model}'. Available: {list(MODEL_REGISTRY.keys())}"
        )

    job_id  = str(uuid.uuid4())
    img_ext = Path(image.filename).suffix or ".png"
    img_path = str(UPLOAD_DIR / f"{job_id}{img_ext}")

    contents = await image.read()
    try:
        img = Image.open(io.BytesIO(contents)).convert("RGB")
        img.save(img_path)
    except Exception as e:
        raise HTTPException(400, f"Invalid image file: {e}")

    params = dict(num_inference_steps=num_inference_steps, seed=seed)
    logger.info(f"Received params: {params}")

    jobs[job_id] = {
        "id": job_id,
        "model": model,
        "prompt": prompt,
        "status": "queued",
        "image_url": f"/uploads/{job_id}{img_ext}",
        "output_url": None,
        "error": None,
        "created_at": time.time(),
        "started_at": None,
        "completed_at": None,
        "duration_seconds": None,
    }

    t = threading.Thread(
        target=process_video_job,
        args=(job_id, model, img_path, prompt, params),
        daemon=True,
    )
    running_threads[job_id] = t
    t.start()
    return JSONResponse({"job_id": job_id, "status": "queued"})


@app.post("/api/jobs/{job_id}/cancel")
def cancel_job(job_id: str):
    if job_id not in jobs:
        raise HTTPException(404, "Job not found")
    status = jobs[job_id]["status"]
    if status in ("completed", "failed", "cancelled"):
        return {"job_id": job_id, "status": status, "message": "Already finished"}
    jobs[job_id]["status"] = "cancelled"
    jobs[job_id]["completed_at"] = time.time()
    logger.info(f"Job {job_id} marked as cancelled")
    return {"job_id": job_id, "status": "cancelled"}


@app.get("/api/jobs/{job_id}")
def get_job(job_id: str):
    if job_id not in jobs:
        raise HTTPException(404, "Job not found")
    return jobs[job_id]


@app.get("/api/jobs")
def list_jobs(limit: int = 20):
    sorted_jobs = sorted(jobs.values(), key=lambda j: j["created_at"], reverse=True)
    return sorted_jobs[:limit]


@app.delete("/api/jobs/{job_id}")
def delete_job(job_id: str):
    if job_id not in jobs:
        raise HTTPException(404, "Job not found")
    if jobs[job_id]["status"] in ("queued", "processing"):
        jobs[job_id]["status"] = "cancelled"
    job = jobs.pop(job_id)
    for url_key in ("image_url", "output_url"):
        url = job.get(url_key)
        if url:
            p = Path(url.lstrip("/"))
            if p.exists():
                p.unlink(missing_ok=True)
    return {"deleted": job_id}


if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000, reload=False)

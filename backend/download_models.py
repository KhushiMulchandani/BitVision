
import os
from pathlib import Path

import requests

REPO_ID = "kkm07/bitvision-models"
FILES = [
    "rf.pkl",
    "xgb.pkl",
    "lstm_model.keras",
    "lstm_scaler.pkl",
    "meta.pkl",
    "metrics.json",
]

ROOT_DIR = Path(__file__).resolve().parent.parent
MODEL_DIR = Path(os.environ.get("MODEL_DIR", ROOT_DIR / "models"))


def download_models():
    token = os.environ.get("HF_TOKEN")

    if not token:
        raise RuntimeError("HF_TOKEN environment variable is missing.")

    MODEL_DIR.mkdir(parents=True, exist_ok=True)

    headers = {"Authorization": f"Bearer {token}"}

    for filename in FILES:
        url = (
            f"https://huggingface.co/{REPO_ID}"
            f"/resolve/main/{filename}"
        )

        destination = MODEL_DIR / filename
        temporary = MODEL_DIR / f"{filename}.part"

        print(f"Downloading {filename}...")

        try:
            with requests.get(
                url,
                headers=headers,
                stream=True,
                timeout=(30, 300),
            ) as response:
                response.raise_for_status()

                with open(temporary, "wb") as file:
                    for chunk in response.iter_content(
                        chunk_size=1024 * 1024
                    ):
                        if chunk:
                            file.write(chunk)

            if not temporary.exists() or temporary.stat().st_size == 0:
                raise RuntimeError(f"Downloaded file is empty: {filename}")

            temporary.replace(destination)
            print(f"Downloaded successfully: {filename}")

        finally:
            if temporary.exists():
                temporary.unlink()

    print(f"\nAll six models downloaded to: {MODEL_DIR}")


if __name__ == "__main__":
    download_models()

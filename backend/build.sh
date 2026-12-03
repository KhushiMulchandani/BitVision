#!/usr/bin/env bash
set -o errexit

echo "Installing production dependencies..."
pip install -r ../requirements-render.txt

echo "Downloading private ML models..."
python download_models.py

echo "Running database migrations..."
python manage.py migrate --noinput

echo "Collecting Django static files..."
python manage.py collectstatic --noinput

echo "Build completed successfully!"
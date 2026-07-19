#!/bin/bash
# Exit immediately if a command exits with a non-zero status
set -e

# Load environment variables from .env file if it exists
if [ -f .env ]; then
  # export variables from .env (ignoring comments)
  export $(grep -v '^#' .env | xargs)
fi

# Request Docker Hub Username if not defined in .env
USERNAME=${DOCKER_HUB_USERNAME:-}
if [ -z "$USERNAME" ] || [ "$USERNAME" = "your_docker_hub_username" ] || [ "$USERNAME" = "sdm" ]; then
  read -p "Enter your Docker Hub username: " INPUT_USERNAME
  if [ ! -z "$INPUT_USERNAME" ]; then
    USERNAME=$INPUT_USERNAME
  fi
fi

TAG=${DOCKER_IMAGE_TAG:-latest}

echo "============================================="
echo "Building and Pushing to Docker Hub"
echo "Username: $USERNAME"
echo "Tag: $TAG"
echo "============================================="

# 1. Build and push backend image
echo "--> Building backend image: $USERNAME/sdm-backend:$TAG..."
docker build -t "$USERNAME/sdm-backend:$TAG" -f ./backend/Dockerfile --target prod ./backend

echo "--> Pushing backend image to Docker Hub..."
docker push "$USERNAME/sdm-backend:$TAG"

# 2. Build and push frontend image
echo "--> Building frontend image: $USERNAME/sdm-frontend:$TAG..."
docker build -t "$USERNAME/sdm-frontend:$TAG" -f ./frontend/Dockerfile ./frontend

echo "--> Pushing frontend image to Docker Hub..."
docker push "$USERNAME/sdm-frontend:$TAG"

echo "============================================="
echo "Successfully built and pushed all images!"
echo "You can deploy using: docker compose -f docker-compose.prod.yml up -d"
echo "============================================="

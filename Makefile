.PHONY: build run stop logs clean

# Build the application image.
build:
	docker compose build

# Start the app and the database, and wait until both are healthy.
run:
	docker compose up -d --wait

# Stop and remove the containers. The data stays in the volume.
stop:
	docker compose down

# Follow the logs of both containers.
logs:
	docker compose logs -f

# Remove the containers AND delete all saved links.
clean:
	docker compose down -v

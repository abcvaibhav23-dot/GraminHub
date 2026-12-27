.PHONY: clean clean-all clean-dry clean-generated db-reset db-seed-demo demo-ready db-backup e2e sanity count-files
.PHONY: e2e-v2

MAX_FILES ?= 250
RUN_E2E ?= 0

# Remove only generated caches/runtime artifacts. Keeps source, venv, and Docker data.
clean:
	@echo "Cleaning runtime artifacts..."
	@find backend -type d \( -name "__pycache__" -o -name ".pytest_cache" -o -name ".mypy_cache" \) -prune -exec rm -rf {} +
	@find backend -type f \( -name "*.pyc" -o -name "*.tmp" -o -name "*.temp" \) -delete
	@find backend/logs -type f ! -name ".gitkeep" -delete 2>/dev/null || true
	@echo "Done."

# Preview what clean would remove.
clean-dry:
	@echo "Dry-run: items that would be removed by clean"
	@find backend -type d \( -name "__pycache__" -o -name ".pytest_cache" -o -name ".mypy_cache" \) -print
	@find backend -type f \( -name "*.pyc" -o -name "*.tmp" -o -name "*.temp" \) -print
	@find backend/logs -type f ! -name ".gitkeep" -print 2>/dev/null || true

# Deeper cleanup, still non-destructive for source code.
clean-all: clean
	@echo "Cleaning extra local artifacts..."
	@rm -rf backend/.coverage backend/htmlcov
	@echo "Done."

# Remove generated local-only artifacts that should never be committed.
clean-generated: clean-all
	@echo "Cleaning generated local environments and backups..."
	@rm -rf backend/venv backend/.pytest_cache
	@rm -f backend/.env
	@find backups -type f ! -name ".gitkeep" -delete 2>/dev/null || true
	@echo "Done."

# Reset PostgreSQL app data (keeps DB/service), then re-seed default categories.
db-reset:
	@echo "Resetting PostgreSQL data..."
	@docker compose exec -T db psql -U marketplace -d marketplace -c "\
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS phone_visible_override BOOLEAN;\
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS call_enabled_override BOOLEAN;\
ALTER TABLE suppliers ADD COLUMN IF NOT EXISTS whatsapp_enabled_override BOOLEAN;\
ALTER TABLE categories ADD COLUMN IF NOT EXISTS key VARCHAR(80);\
ALTER TABLE categories ADD COLUMN IF NOT EXISTS is_enabled BOOLEAN NOT NULL DEFAULT TRUE;\
TRUNCATE TABLE call_logs, reviews, bookings, supplier_services, suppliers, users, categories RESTART IDENTITY CASCADE;\
CREATE UNIQUE INDEX IF NOT EXISTS ux_categories_key ON categories (key);\
INSERT INTO categories (key, name, is_enabled) VALUES \
  ('building_material', 'Building Materials', TRUE), \
  ('vehicle_booking', 'Vehicle Booking', TRUE), \
  ('agriculture_supplies', 'Agriculture Supplies', FALSE), \
  ('equipment_rental', 'Equipment Rental', FALSE), \
  ('local_services', 'Local Services', FALSE);"
	@echo "DB reset completed."

# Seed demo supplier/user/admin and sample business data.
db-seed-demo:
	@echo "Seeding demo data..."
	@seed_file="scripts/seed_demo.sql"; \
	if [ ! -f "$$seed_file" ]; then seed_file="scripts/seed_demo.sql.example"; fi; \
	docker compose exec -T db psql -U marketplace -d marketplace < "$$seed_file"
	@echo "Demo seed completed."

# Reset data and immediately seed demo accounts/data (recommended for demos).
demo-ready: db-reset db-seed-demo
	@echo "Demo data is ready."

# Export starter SQL backup using pg_dump.
db-backup:
	@mkdir -p backups
	@ts=$$(date +%Y%m%d_%H%M%S); \
	echo "Creating backup backups/starter_backup_$${ts}.sql ..."; \
	docker compose exec -T db pg_dump -U marketplace -d marketplace > backups/starter_backup_$${ts}.sql; \
	echo "Backup created: backups/starter_backup_$${ts}.sql"

# Run live end-to-end API scenario against running backend.
e2e:
	@./scripts/e2e_auto.sh

# Run v2 API end-to-end scenario against running backend.
e2e-v2:
	@./scripts/e2e_v2.sh

# Count files that should matter for review/merge size.
count-files:
	@count=$$(git ls-files | wc -l | tr -d ' '); \
	echo "Tracked file count: $$count"; \
	if [ "$$count" -gt "$(MAX_FILES)" ]; then \
		echo "File count exceeds MAX_FILES=$(MAX_FILES)"; \
		exit 1; \
	fi

# Lightweight sanity checks before commit/merge.
sanity:
	@echo "Running compile sanity..."
	@if docker compose ps -q backend >/dev/null 2>&1; then \
		docker compose exec -T backend python -m compileall /app/app >/dev/null; \
	else \
		PYTHONPYCACHEPREFIX=/tmp/pycache python3 -m compileall backend/app >/dev/null; \
	fi
	@echo "Compile sanity passed."
	@if docker compose ps -q backend >/dev/null 2>&1; then \
		echo "Running pytest (docker backend)..."; \
		docker compose exec -T backend sh -lc 'cd /app && PYTHONPATH=/app pytest -q'; \
	elif [ -x backend/venv/bin/pytest ]; then \
		echo "Running pytest (local venv)..."; \
		cd backend && ./venv/bin/pytest -q; \
	else \
		echo "Skipping pytest (no docker backend and backend/venv not found)."; \
	fi
	@if [ "$(RUN_E2E)" = "1" ]; then \
		if curl -fsS http://localhost:8001/health >/dev/null 2>&1; then \
			echo "Backend health check OK. Running E2E against the configured database..."; \
			./scripts/e2e.sh; \
		else \
			echo "Skipping E2E (backend not running on http://localhost:8001)."; \
		fi; \
	else \
		echo "Skipping E2E by default; set RUN_E2E=1 only when the configured database is disposable."; \
	fi
	@$(MAKE) count-files

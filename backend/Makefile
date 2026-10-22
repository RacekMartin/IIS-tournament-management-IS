.PHONY: run db-start db-reset db-migrate db-generate db-shell db-tables db-dump db-studio

# Connection string is read from .env so credentials are not duplicated here.
# The trailing "?schema=public" is Prisma-specific and rejected by psql, so it is stripped.
DB_URL := $(shell grep '^DATABASE_URL_LOCAL=' .env | cut -d= -f2- | tr -d '"' | sed 's/?.*$$//')

run: db-migrate db-generate
	NODE_ENV=dev npm run dev

db-start:
	NODE_ENV=dev npx prisma@7 dev --detach

db-reset:
	NODE_ENV=dev npx prisma migrate reset --force

db-migrate:
	NODE_ENV=dev npx prisma migrate deploy

db-generate:
	NODE_ENV=dev npx prisma generate

# Interactive psql session against the local dev database.
db-shell:
	psql "$(DB_URL)"

# Just the table list.
db-tables:
	psql "$(DB_URL)" -c '\dt'

# Text dump: every row of every public table (pipe to a file or `less`).
db-dump:
	@for t in $$(psql "$(DB_URL)" -tAc "select tablename from pg_tables where schemaname = 'public' and tablename <> '_prisma_migrations' order by 1"); do \
		printf '\n===== %s =====\n' "$$t"; \
		psql "$(DB_URL)" -P pager=off -c "select * from \"$$t\";"; \
	done

# Visual table browser at http://localhost:5555.
db-studio:
	NODE_ENV=dev npx prisma@7 studio

.PHONY: run db-start db-migrate db-generate

run: db-migrate db-generate
	NODE_ENV=dev npm run dev

db-start:
	NODE_ENV=dev npx prisma@7 dev --detach

db-migrate:
	NODE_ENV=dev npx prisma migrate deploy

db-generate:
	NODE_ENV=dev npx prisma generate

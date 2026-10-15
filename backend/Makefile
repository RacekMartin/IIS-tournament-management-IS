.PHONY: run db-start db-migrate db-generate

run: db-migrate db-generate
	IS_DEV=dev npm run dev

db-start:
	IS_DEV=dev npx prisma@7 dev --detach

db-migrate:
	IS_DEV=dev npx prisma migrate deploy

db-generate:
	IS_DEV=dev npx prisma generate

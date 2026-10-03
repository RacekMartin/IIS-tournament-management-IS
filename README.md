# IIS-project-2026

## Set up from scratch

Run `./setup.sh` to create the React frontend and Express/Prisma backend in this
directory. The script refuses to overwrite an existing `frontend/` or
`backend/` directory. To use a different destination, pass it as an argument:

```bash
./setup.sh /path/to/new-project
```

The script requires Node.js and npm. After setup, set `DATABASE_URL` in
`backend/.env` to your PostgreSQL connection string before running database
commands.
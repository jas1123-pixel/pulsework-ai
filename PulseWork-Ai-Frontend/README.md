# PulseWork AI frontend

## Run locally

```sh
npm install
npm run dev -- --host 127.0.0.1 --port 5174
```

The frontend calls the local backend at `http://127.0.0.1:5050/api` by default. To use another backend, create `.env.local` with:

```env
VITE_API_URL=http://127.0.0.1:5050/api
```

For a deployed frontend, set `VITE_API_URL` to the backend URL. The frontend adds `/api` if it is not already present; rebuild and redeploy the frontend after changing this variable.

Start the backend separately; setup instructions are in [../PulseWork-Ai-Backend/README.md](../PulseWork-Ai-Backend/README.md). Register and sign in through the API. Tasks and uploaded files are stored by the backend, and API requests use the saved login token.

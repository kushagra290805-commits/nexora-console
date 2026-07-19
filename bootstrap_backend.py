import os

dirs = [
    "api",
    "services",
    "adapters",
    "websocket",
    "events",
    "repositories",
    "models",
    "schemas",
    "security",
    "config"
]

base = r"d:\ODOO\nexora-console\backend"

if not os.path.exists(base):
    os.makedirs(base)

for d in dirs:
    path = os.path.join(base, d)
    if not os.path.exists(path):
        os.makedirs(path)
        # Create an __init__.py in each to make them packages
        with open(os.path.join(path, "__init__.py"), "w") as f:
            pass

with open(os.path.join(base, "main.py"), "w") as f:
    f.write("""from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="Nexora Backend API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.get("/health")
def health_check():
    return {"status": "ok"}
""")

with open(os.path.join(base, "requirements.txt"), "w") as f:
    f.write("fastapi\nuvicorn\npydantic\npyjwt\npython-dotenv\nxmlrpc\nwebsockets\n")

print("Backend structure created successfully.")

import os
import json
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from dotenv import load_dotenv
from groq import Groq

# Load .env variables
load_dotenv()

app = FastAPI(title="Living Ledger DM API")

# Enable CORS so your frontend HTML file can communicate with localhost:3001
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

GROQ_API_KEY = os.getenv("GROQ_API_KEY", "")
client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None

class DMRequest(BaseModel):
    system: str
    userMessage: str

@app.post("/api/dm")
async def dm_endpoint(payload: DMRequest):
    if not client:
        raise HTTPException(
            status_code=500, 
            detail="GROQ_API_KEY is missing from environment variables."
        )

    try:
        chat_completion = client.chat.completions.create(
            messages=[
                {"role": "system", "content": payload.system},
                {"role": "user", "content": payload.userMessage}
            ],
            model="llama-3.3-70b-versatile",
            response_format={"type": "json_object"},
            temperature=0.7,
            max_tokens=1000
        )

        response_text = chat_completion.choices[0].message.content
        parsed_json = json.loads(response_text)
        
        return {"text": json.dumps(parsed_json)}

    except json.JSONDecodeError:
        raise HTTPException(status_code=500, detail="LLM returned invalid JSON.")
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
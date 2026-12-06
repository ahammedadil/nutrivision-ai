import os
from google import genai
from google.genai import types
import json
import base64
from io import BytesIO
from PIL import Image
from pydantic import BaseModel, Field

CURRENT_KEY_INDEX = 0

class Nutrition(BaseModel):
    name: str
    calories: int
    protein: int
    carbs: int
    fat: int
    fiber: int
    sugar: int
    serving_size: str

class FoodResponse(BaseModel):
    foods: list[Nutrition]

class GeminiService:
    def _compress_image(self, path):
        with Image.open(path) as img:
            img = img.convert('RGB')
            # Reduce resolution to max 800x800 and compress aggressively
            img.thumbnail((800, 800))
            buffer = BytesIO()
            img.save(buffer, format='JPEG', quality=70)
            return buffer.getvalue()

    def __init__(self):
        pass
        
    def _get_client(self):
        global CURRENT_KEY_INDEX
        keys_str = os.environ.get("GEMINI_API_KEY", "")
        keys = [k.strip() for k in keys_str.split(",") if k.strip()]
        if not keys:
            raise ValueError("GEMINI_API_KEY environment variable is not set!")
        
        CURRENT_KEY_INDEX = CURRENT_KEY_INDEX % len(keys)
        return genai.Client(api_key=keys[CURRENT_KEY_INDEX], http_options=types.HttpOptions(timeout=20000)), keys

    def _fallback_openai(self, compressed_bytes, prompt, last_gemini_error=None):
        openai_key = os.environ.get("OPENAI_API_KEY")
        if not openai_key:
            raise Exception(f"Gemini failed: {last_gemini_error}")
            
        print("Initiating OpenAI Fallback...")
        import openai
        client = openai.OpenAI(api_key=openai_key, timeout=15.0)
        base64_image = base64.b64encode(compressed_bytes).decode('utf-8')
        
        try:
            response = client.chat.completions.create(
                model="gpt-4o-mini",
                response_format={ "type": "json_object" },
                messages=[
                    {
                        "role": "user",
                        "content": [
                            {"type": "text", "text": prompt + "\\n\\nYou must respond with a JSON object containing a 'foods' array."},
                            {
                                "type": "image_url",
                                "image_url": {
                                    "url": f"data:image/jpeg;base64,{base64_image}"
                                }
                            }
                        ]
                    }
                ],
                max_tokens=800,
                temperature=0.1
            )
            raw_text = response.choices[0].message.content.strip()
            parsed_json = json.loads(raw_text)
            return parsed_json.get("foods", [])
        except Exception as e:
            print("OpenAI Fallback failed:", e)
            raise Exception(f"Gemini failed ({last_gemini_error}); OpenAI Fallback failed ({str(e)})")

    def analyze_image(self, image_path):
        global CURRENT_KEY_INDEX
        
        prompt = """
        You are an expert nutritionist and food AI.
        Look at this image and carefully identify every single food item present.
        
        CRITICAL INSTRUCTIONS FOR ACCURACY:
        1. COUNT THE EXACT QUANTITY: If there are multiple pieces of the same food (e.g., 2 Samosas, 3 Idlis, 4 slices of pizza), you MUST count them.
        2. MULTIPLY THE NUTRITION: If you see 3 Idlis, you must calculate the macros for ONE Idli, and then MULTIPLY everything (calories, protein, carbs, fat, fiber, sugar) by 3. 
        3. NAMING: Name the food with the quantity included (e.g., "Idli (3 pieces)", "Samosa (2 pieces)").
        4. SERVING SIZE: Set the serving_size field to the exact quantity you counted (e.g., "3 pieces", "1 full bowl", "2 slices").
        
        Be as highly accurate as possible with the nutritional estimation based on the visual size and quantity of the food in the image.
        """
        
        import time
        last_error = None
        compressed_bytes = self._compress_image(image_path)
        
        models = ['gemini-3.8-flash', 'gemini-3.5-flash-lite', 'gemini-2.5-flash']
        keys_str = os.environ.get("GEMINI_API_KEY", "")
        num_keys = len([k for k in keys_str.split(",") if k.strip()])
        max_attempts = min(max(4, num_keys * len(models)), 8)

        # Try across models and keys to handle per-model/per-project quotas and 503s
        for attempt in range(max_attempts):
            model_name = models[attempt % len(models)]
            try:
                client, keys = self._get_client()
                response = client.models.generate_content(
                    model=model_name,
                    contents=[
                        prompt,
                        types.Part.from_bytes(
                            data=compressed_bytes,
                            mime_type='image/jpeg',
                        )
                    ],
                    config=types.GenerateContentConfig(
                        response_mime_type="application/json",
                        response_schema=FoodResponse,
                        temperature=0.1,
                    ),
                )
                
                parsed_json = json.loads(response.text)
                return parsed_json.get("foods", [])
            except Exception as e:
                error_str = str(e)
                last_error = e
                
                # Rotate to the next API key & model on rate limits (429), auth errors, or missing model (404)
                if any(code in error_str for code in ('429', '400', '401', '403', '404', 'API_KEY_INVALID', 'PERMISSION_DENIED')) and attempt < max_attempts - 1:
                    print(f"Attempt {attempt+1} ({model_name}, key {CURRENT_KEY_INDEX + 1}) failed ({error_str[:80]}). Rotating...")
                    if '404' not in error_str:
                        CURRENT_KEY_INDEX = (CURRENT_KEY_INDEX + 1) % max(1, num_keys)
                    time.sleep(0.2)
                    continue
                    
                # If Google is overloaded, brief pause and try again
                elif '503' in error_str and attempt < max_attempts - 1:
                    time.sleep(1.5)
                    continue
                    
                print(f"Gemini attempt {attempt+1} failed:", e)
                
        # If we reach here, Gemini completely failed all retries. Trigger OpenAI Fallback!
        print("All Gemini retries failed. Triggering OpenAI Fallback...")
        return self._fallback_openai(compressed_bytes, prompt, last_error)


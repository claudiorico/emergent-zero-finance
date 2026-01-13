from fastapi import FastAPI, APIRouter, HTTPException, Depends
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel
from typing import Optional
import yfinance as yf
import aiohttp
from datetime import datetime, timezone, timedelta
import firebase_admin
from firebase_admin import credentials, auth

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

app = FastAPI()
api_router = APIRouter(prefix="/api")
security = HTTPBearer()

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

try:
    if not firebase_admin._apps:
        firebase_app = firebase_admin.initialize_app()
        logger.info("Firebase Admin initialized successfully")
except Exception as e:
    logger.warning(f"Firebase Admin initialization skipped: {e}")

async def verify_token(credentials: HTTPAuthorizationCredentials = Depends(security)):
    try:
        decoded = auth.verify_id_token(credentials.credentials)
        return decoded
    except Exception as e:
        raise HTTPException(status_code=401, detail=f"Authentication failed: {str(e)}")

class PriceResponse(BaseModel):
    ticker: str
    price: Optional[float]
    currency: str
    timestamp: str
    change: Optional[float] = None
    changePercent: Optional[float] = None

@api_router.get("/")
async def root():
    return {"message": "ZeroShare Finance API", "status": "online"}

@api_router.get("/prices/quote/{ticker}", response_model=PriceResponse)
async def get_stock_price(ticker: str):
    try:
        cached = await db.price_cache.find_one(
            {"ticker": ticker, "timestamp": {"$gte": datetime.now(timezone.utc) - timedelta(minutes=5)}}
        )
        
        if cached:
            return PriceResponse(
                ticker=ticker,
                price=cached['price'],
                currency=cached.get('currency', 'BRL'),
                timestamp=cached['timestamp'].isoformat(),
                change=cached.get('change'),
                changePercent=cached.get('changePercent')
            )
        
        stock = yf.Ticker(ticker)
        info = stock.info
        history = stock.history(period='1d')
        
        if history.empty:
            raise HTTPException(status_code=404, detail=f"Ticker {ticker} not found")
        
        current_price = history['Close'].iloc[-1]
        prev_close = info.get('previousClose', current_price)
        change = current_price - prev_close
        change_percent = (change / prev_close * 100) if prev_close else 0
        
        price_data = {
            "ticker": ticker,
            "price": float(current_price),
            "currency": info.get('currency', 'BRL'),
            "change": float(change),
            "changePercent": float(change_percent),
            "timestamp": datetime.now(timezone.utc)
        }
        
        await db.price_cache.insert_one(price_data)
        
        return PriceResponse(
            ticker=ticker,
            price=price_data['price'],
            currency=price_data['currency'],
            timestamp=price_data['timestamp'].isoformat(),
            change=price_data['change'],
            changePercent=price_data['changePercent']
        )
    except Exception as e:
        logger.error(f"Error fetching price for {ticker}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/prices/crypto/{symbol}", response_model=PriceResponse)
async def get_crypto_price(symbol: str):
    try:
        cached = await db.price_cache.find_one(
            {"ticker": symbol, "timestamp": {"$gte": datetime.now(timezone.utc) - timedelta(minutes=5)}}
        )
        
        if cached:
            return PriceResponse(
                ticker=symbol,
                price=cached['price'],
                currency='USD',
                timestamp=cached['timestamp'].isoformat(),
                change=cached.get('change'),
                changePercent=cached.get('changePercent')
            )
        
        url = f"https://api.coingecko.com/api/v3/simple/price?ids={symbol}&vs_currencies=usd&include_24hr_change=true"
        async with aiohttp.ClientSession() as session:
            async with session.get(url) as response:
                if response.status != 200:
                    raise HTTPException(status_code=404, detail=f"Crypto {symbol} not found")
                data = await response.json()
        
        if symbol not in data:
            raise HTTPException(status_code=404, detail=f"Crypto {symbol} not found")
        
        price = data[symbol]['usd']
        change_percent = data[symbol].get('usd_24h_change', 0)
        
        price_data = {
            "ticker": symbol,
            "price": float(price),
            "currency": "USD",
            "change": 0,
            "changePercent": float(change_percent),
            "timestamp": datetime.now(timezone.utc)
        }
        
        await db.price_cache.insert_one(price_data)
        
        return PriceResponse(
            ticker=symbol,
            price=price_data['price'],
            currency='USD',
            timestamp=price_data['timestamp'].isoformat(),
            change=0,
            changePercent=price_data['changePercent']
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching crypto price for {symbol}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

@api_router.get("/prices/search/{query}")
async def search_assets(query: str):
    try:
        results = []
        search_query = query.upper()
        
        try:
            ticker = yf.Ticker(search_query)
            info = ticker.info
            if info.get('symbol'):
                results.append({
                    "ticker": info['symbol'],
                    "name": info.get('longName', info['symbol']),
                    "type": "stock"
                })
        except:
            pass
        
        return {"results": results[:10]}
    except Exception as e:
        logger.error(f"Error searching assets: {str(e)}")
        return {"results": []}

@api_router.get("/assets/info/{ticker}")
async def get_asset_info(ticker: str):
    try:
        # Adiciona .SA para ativos brasileiros se não tiver sufixo
        search_ticker = ticker
        if not any(suffix in ticker.upper() for suffix in ['.SA', '.US', '.B']):
            search_ticker = f"{ticker}.SA"
        
        stock = yf.Ticker(search_ticker)
        info = stock.info
        
        if not info or 'symbol' not in info:
            raise HTTPException(status_code=404, detail=f"Asset {ticker} not found")
        
        return {
            "ticker": ticker,
            "name": info.get('longName') or info.get('shortName') or ticker,
            "currency": info.get('currency', 'BRL'),
            "exchange": info.get('exchange', 'SAO'),
            "sector": info.get('sector'),
            "industry": info.get('industry')
        }
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Error fetching asset info for {ticker}: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))

app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()

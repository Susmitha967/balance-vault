import { createClient } from 'redis';
import { config } from '../config/index.js';

type RedisClientType = ReturnType<typeof createClient>;

let redisClient: RedisClientType | null = null;
let isConnected = false;

// Fallback in-memory store for when Redis is offline
const memoryStore = new Map<string, { count: number; expiresAt: number }>();

export const initRedis = async () => {
  if (config.redisUrl) {
    try {
      redisClient = createClient({
        url: config.redisUrl,
        socket: {
          reconnectStrategy: (retries) => {
            if (retries > 3) {
              return false; // Stop retrying after 3 attempts, fallback to in-memory
            }
            return Math.min(retries * 100, 1000);
          },
        },
      });

      redisClient.on('error', (err) => {
        // Log warning without crashing
        isConnected = false;
      });

      redisClient.on('connect', () => {
        isConnected = true;
        console.log('✅ Connected to Redis cache service');
      });

      await redisClient.connect();
    } catch (err) {
      console.warn('⚠️  Redis unavailable, falling back to secure in-memory store.');
      isConnected = false;
    }
  }
};

export const getRedisClient = () => redisClient;
export const isRedisConnected = () => isConnected;

// Rate limiting increment helper
export const checkRateLimit = async (
  key: string,
  windowMs: number,
  maxLimit: number
): Promise<{ allowed: boolean; remaining: number; resetTime: number }> => {
  const now = Date.now();

  if (isConnected && redisClient) {
    try {
      const current = await redisClient.incr(key);
      if (current === 1) {
        await redisClient.pExpire(key, windowMs);
      }
      const ttl = await redisClient.pTTL(key);
      const resetTime = now + (ttl > 0 ? ttl : windowMs);
      return {
        allowed: current <= maxLimit,
        remaining: Math.max(0, maxLimit - current),
        resetTime,
      };
    } catch (e) {
      // Fallback to memory on failure
    }
  }

  // Memory fallback
  const existing = memoryStore.get(key);
  if (!existing || now > existing.expiresAt) {
    memoryStore.set(key, { count: 1, expiresAt: now + windowMs });
    return {
      allowed: true,
      remaining: maxLimit - 1,
      resetTime: now + windowMs,
    };
  }

  existing.count += 1;
  const allowed = existing.count <= maxLimit;
  return {
    allowed,
    remaining: Math.max(0, maxLimit - existing.count),
    resetTime: existing.expiresAt,
  };
};


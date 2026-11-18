package com.nczy.coalsales.security;

import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;

import java.time.Duration;

/**
 * Token 白名单存储：管理登录态在 Redis 中的读写
 */
@Component
public class TokenStore {

    private final StringRedisTemplate redis;

    private static final String TOKEN_KEY = "coal:login:token:";
    private static final String USER_KEY  = "coal:login:user:";

    public TokenStore(StringRedisTemplate redis) {
        this.redis = redis;
    }

    /** 登录成功写入：token→userId 主索引 + userId→token 反向索引 */
    public void save(String token, Long userId, Duration ttl) {
        redis.opsForValue().set(TOKEN_KEY + token, String.valueOf(userId), ttl);
        redis.opsForValue().set(USER_KEY + userId, token, ttl);
    }

    /** 根据 token 拿 userId；不存在返回 null（说明已登出/被踢/过期） */
    public Long getUserId(String token) {
        String v = redis.opsForValue().get(TOKEN_KEY + token);
        return v == null ? null : Long.valueOf(v);
    }

    /** 登出：删主索引 + 反向索引 */
    public void remove(String token) {
        Long userId = getUserId(token);
        redis.delete(TOKEN_KEY + token);
        if (userId != null) {
            String cur = redis.opsForValue().get(USER_KEY + userId);
            if (token.equals(cur)) {
                redis.delete(USER_KEY + userId);
            }
        }
    }

    /** 强制下线（改密码/禁用用户/管理员踢人时调用） */
    public void kickUser(Long userId) {
        String token = redis.opsForValue().get(USER_KEY + userId);
        if (token != null) {
            redis.delete(TOKEN_KEY + token);
        }
        redis.delete(USER_KEY + userId);
    }
}

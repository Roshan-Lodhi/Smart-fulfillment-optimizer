package com.sfo.backend.security;

import com.sfo.backend.model.User;
import io.jsonwebtoken.Claims;
import io.jsonwebtoken.Jwts;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;

import javax.crypto.SecretKey;
import java.nio.charset.StandardCharsets;
import java.util.Date;
import java.util.Map;
import java.util.function.Function;

@Service
public class JwtService {

    private static final String CLAIM_ROLE = "role";
    private static final String CLAIM_USER_ID = "userId";
    private static final String CLAIM_TOKEN_TYPE = "tokenType";
    private static final String TYPE_ACCESS = "access";
    private static final String TYPE_REFRESH = "refresh";

    private final SecretKey signingKey;
    private final long accessExpirationMs;
    private final long refreshExpirationMs;

    public JwtService(
            @Value("${app.jwt.secret}") String secret,
            @Value("${app.jwt.access-expiration-ms}") long accessExpirationMs,
            @Value("${app.jwt.refresh-expiration-ms}") long refreshExpirationMs
    ) {
        byte[] keyBytes = secret.getBytes(StandardCharsets.UTF_8);
        if (keyBytes.length < 32) {
            throw new IllegalArgumentException("app.jwt.secret must be at least 32 bytes for HS256");
        }
        this.signingKey = Keys.hmacShaKeyFor(keyBytes);
        this.accessExpirationMs = accessExpirationMs;
        this.refreshExpirationMs = refreshExpirationMs;
    }

    public String generateAccessToken(User user) {
        return buildToken(
                user,
                Map.of(
                        CLAIM_ROLE, user.getRole().name(),
                        CLAIM_USER_ID, user.getId() != null ? user.getId() : "",
                        CLAIM_TOKEN_TYPE, TYPE_ACCESS
                ),
                accessExpirationMs
        );
    }

    public String generateRefreshToken(User user) {
        return buildToken(
                user,
                Map.of(
                        CLAIM_TOKEN_TYPE, TYPE_REFRESH,
                        CLAIM_USER_ID, user.getId() != null ? user.getId() : ""
                ),
                refreshExpirationMs
        );
    }

    public long getAccessExpirationMs() {
        return accessExpirationMs;
    }

    public String extractEmail(String token) {
        return extractClaim(token, Claims::getSubject);
    }

    public boolean isAccessTokenValid(String token, String expectedEmail) {
        Claims claims = extractAllClaims(token);
        String tokenType = claims.get(CLAIM_TOKEN_TYPE, String.class);
        return TYPE_ACCESS.equals(tokenType)
                && expectedEmail.equalsIgnoreCase(claims.getSubject())
                && !isTokenExpired(claims);
    }

    public boolean isRefreshTokenValid(String token) {
        Claims claims = extractAllClaims(token);
        String tokenType = claims.get(CLAIM_TOKEN_TYPE, String.class);
        return TYPE_REFRESH.equals(tokenType) && !isTokenExpired(claims);
    }

    public <T> T extractClaim(String token, Function<Claims, T> resolver) {
        return resolver.apply(extractAllClaims(token));
    }

    private String buildToken(User user, Map<String, Object> extraClaims, long expirationMs) {
        Date now = new Date();
        Date expiry = new Date(now.getTime() + expirationMs);

        return Jwts.builder()
                .claims(extraClaims)
                .subject(user.getEmail())
                .issuedAt(now)
                .expiration(expiry)
                .signWith(signingKey)
                .compact();
    }

    private Claims extractAllClaims(String token) {
        return Jwts.parser()
                .verifyWith(signingKey)
                .build()
                .parseSignedClaims(token)
                .getPayload();
    }

    private boolean isTokenExpired(Claims claims) {
        return claims.getExpiration().before(new Date());
    }
}

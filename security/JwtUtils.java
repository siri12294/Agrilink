package com.agrilink.security;
import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.stereotype.Component;
import java.security.Key;
import java.util.Date;
@Component
public class JwtUtils {
    @Value("${app.jwt.secret}") private String jwtSecret;
    @Value("${app.jwt.expiration}") private long jwtExpiration;
    private Key key() { return Keys.hmacShaKeyFor(jwtSecret.getBytes()); }
    public String generateToken(UserDetails u) {
        return Jwts.builder().setSubject(u.getUsername()).setIssuedAt(new Date())
                .setExpiration(new Date(System.currentTimeMillis()+jwtExpiration))
                .signWith(key(),SignatureAlgorithm.HS256).compact();
    }
    public String getUsernameFromToken(String t) {
        return Jwts.parserBuilder().setSigningKey(key()).build().parseClaimsJws(t).getBody().getSubject();
    }
    public boolean validateToken(String t) {
        try { Jwts.parserBuilder().setSigningKey(key()).build().parseClaimsJws(t); return true; }
        catch(Exception e) { return false; }
    }
}

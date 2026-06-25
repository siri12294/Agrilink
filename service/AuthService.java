package com.agrilink.service;
import com.agrilink.dto.*;
import com.agrilink.entity.User;
import com.agrilink.repository.UserRepository;
import com.agrilink.security.JwtUtils;
import com.agrilink.security.UserDetailsServiceImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.*;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import java.util.HashMap;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class AuthService {
    private final UserRepository userRepo;
    private final PasswordEncoder encoder;
    private final JwtUtils jwtUtils;
    private final AuthenticationManager authManager;
    private final UserDetailsServiceImpl udService;

    public Map<String,Object> register(RegisterRequest r) {
        if(userRepo.existsByEmail(r.getEmail())) throw new RuntimeException("Email already registered");
        User.Role role = User.Role.valueOf(r.getRole().toUpperCase());
        User user = User.builder()
                .name(r.getName()).email(r.getEmail())
                .password(encoder.encode(r.getPassword()))
                .phone(r.getPhone()).role(role).address(r.getAddress())
                .farmName(r.getFarmName()).farmLocation(r.getFarmLocation())
                .farmDescription(r.getFarmDescription())
                .vehicleType(r.getVehicleType()).vehicleNumber(r.getVehicleNumber())
                .serviceArea(r.getServiceArea()).active(true).build();
        user = userRepo.save(user);
        UserDetails ud = udService.loadUserByUsername(user.getEmail());
        String token = jwtUtils.generateToken(ud);
        Map<String,Object> result = new HashMap<>();
        result.put("token", token);
        result.put("role", user.getRole().name());
        result.put("userId", user.getId());
        result.put("name", user.getName());
        result.put("email", user.getEmail());
        result.put("phone", user.getPhone());
        result.put("address", user.getAddress());
        result.put("farmName", user.getFarmName());
        result.put("farmLocation", user.getFarmLocation());
        result.put("vehicleType", user.getVehicleType());
        result.put("vehicleNumber", user.getVehicleNumber());
        result.put("serviceArea", user.getServiceArea());
        return result;
    }

    public Map<String,Object> login(AuthRequest r) {
        authManager.authenticate(new UsernamePasswordAuthenticationToken(r.getEmail(), r.getPassword()));
        User user = userRepo.findByEmail(r.getEmail()).orElseThrow();
        UserDetails ud = udService.loadUserByUsername(user.getEmail());
        String token = jwtUtils.generateToken(ud);
        Map<String,Object> result = new HashMap<>();
        result.put("token", token);
        result.put("role", user.getRole().name());
        result.put("userId", user.getId());
        result.put("name", user.getName());
        result.put("email", user.getEmail());
        result.put("phone", user.getPhone());
        result.put("address", user.getAddress());
        result.put("farmName", user.getFarmName());
        result.put("farmLocation", user.getFarmLocation());
        result.put("vehicleType", user.getVehicleType());
        result.put("vehicleNumber", user.getVehicleNumber());
        result.put("serviceArea", user.getServiceArea());
        return result;
    }
}

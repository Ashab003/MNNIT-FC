package com.example.mnnit_fc.auth;

import com.example.mnnit_fc.auth.dto.*;
import com.example.mnnit_fc.player.UserService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RequestMapping("/api/auth")
@RequiredArgsConstructor
@RestController
public class AuthController {

    private final AuthenticationService authenticationService;
    private final UserService userService;

    @PostMapping("/login")
    public ResponseEntity<LoginResponseDTO> login(@Valid @RequestBody LoginRequestDTO loginRequestDTO){
        return ResponseEntity.ok(authenticationService.login(loginRequestDTO));
    }

    @PostMapping("/register")
    public ResponseEntity<RegisterUserResponseDTO> register(
            @Valid @RequestBody RegisterUserRequestDTO request
    ) {
        // Calls the massive transactional method we just built
        RegisterUserResponseDTO response = authenticationService.registerUser(request);

        // Returns HTTP 200 OK with your success message
        return ResponseEntity.ok(response);
    }

    // Who is logged in: lets the frontend restore a session and pick the right screens by role.
    @GetMapping("/me")
    public ResponseEntity<MeResponseDTO> me(){
        return ResponseEntity.ok(
                userService.getMe()
        );
    }




}
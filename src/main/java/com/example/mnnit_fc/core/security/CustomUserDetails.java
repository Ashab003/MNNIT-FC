package com.example.mnnit_fc.core.security;

import com.example.mnnit_fc.core.enums.Role;
import com.example.mnnit_fc.player.entity.User;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;
import java.util.Collection;
import java.util.Collections;
import java.util.List;

public class CustomUserDetails implements UserDetails {

    private final User user;

    public CustomUserDetails(User user) {
        this.user = user;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        // Maps your Role enum (e.g., ROLE_ADMIN) into a Spring Security Authority
        SimpleGrantedAuthority role = new SimpleGrantedAuthority(user.getRole().name());
        // A super admin keeps ROLE_ADMIN and also gets ROLE_SUPER_ADMIN (only while they are still an admin)
        if (user.isSuperAdmin() && user.getRole() == Role.ROLE_ADMIN) {
            return List.of(role, new SimpleGrantedAuthority("ROLE_SUPER_ADMIN"));
        }
        return Collections.singleton(role);
    }

    @Override
    public String getPassword() {
        return user.getPassword();
    }

    @Override
    public String getUsername() {
        // We use email as the username for login purposes
        return user.getEmail();
    }

    @Override
    public boolean isAccountNonExpired() {
        return true;
    }

    @Override
    public boolean isAccountNonLocked() {
        return true;
    }

    @Override
    public boolean isCredentialsNonExpired() {
        return true;
    }

    @Override
    public boolean isEnabled() {
        // If the admin hasn't approved them, Spring blocks the login here!
        return user.getIsApproved();
    }

    // Optional: Expose the raw User entity if you need it in controllers
    public User getUser() {
        return this.user;
    }
}
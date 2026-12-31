package com.trendenden.backend.auth.config;

import org.springframework.boot.context.properties.EnableConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/** Binds {@link JwtProperties}. */
@Configuration
@EnableConfigurationProperties(JwtProperties.class)
public class AuthConfig {
}

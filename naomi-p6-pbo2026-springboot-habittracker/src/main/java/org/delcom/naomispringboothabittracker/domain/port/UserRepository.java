package org.delcom.naomispringboothabittracker.domain.port;

import org.delcom.naomispringboothabittracker.domain.model.User;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserRepository {
    User save(User user);

    Optional<User> findById(UUID id);

    Optional<User> findByUsername(String username);

    List<User> findAllOrderByCreatedAtDesc();

    boolean existsByUsername(String username);
}

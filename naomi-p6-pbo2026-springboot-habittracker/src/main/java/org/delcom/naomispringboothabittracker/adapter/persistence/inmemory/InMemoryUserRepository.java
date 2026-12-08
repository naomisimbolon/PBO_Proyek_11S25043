package org.delcom.naomispringboothabittracker.adapter.persistence.inmemory;

import org.delcom.naomispringboothabittracker.domain.model.User;
import org.delcom.naomispringboothabittracker.domain.port.UserRepository;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;

public class InMemoryUserRepository implements UserRepository {

    private final Map<UUID, User> store = new ConcurrentHashMap<>();

    @Override
    public User save(User user) {
        store.put(user.id(), user);
        return user;
    }

    @Override
    public Optional<User> findById(UUID id) {
        return Optional.ofNullable(store.get(id));
    }

    @Override
    public Optional<User> findByUsername(String username) {
        if (username == null) return Optional.empty();
        return store.values().stream()
                .filter(u -> u.username().equalsIgnoreCase(username))
                .findFirst();
    }

    @Override
    public List<User> findAllOrderByCreatedAtDesc() {
        return store.values().stream()
                .sorted(Comparator.comparing(User::createdAt).reversed())
                .toList();
    }

    @Override
    public boolean existsByUsername(String username) {
        return findByUsername(username).isPresent();
    }
}

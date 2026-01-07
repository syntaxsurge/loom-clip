module loomclip::kyc_registry {
    use aptos_framework::account;
    use aptos_framework::event;
    use aptos_std::table::{Self, Table};
    use std::signer;
    use std::vector;

    const E_ALREADY_INITIALIZED: u64 = 1;
    const E_NOT_INITIALIZED: u64 = 2;
    const E_NOT_ADMIN: u64 = 3;

    struct KycStatusChangedEvent has drop, store {
        wallet: address,
        verified: bool,
        operator: address,
    }

    struct Registry has key {
        admin: address,
        managers: Table<address, bool>,
        verified: Table<address, bool>,
        events: event::EventHandle<KycStatusChangedEvent>,
    }

    fun assert_initialized() {
        assert!(exists<Registry>(@loomclip), E_NOT_INITIALIZED);
    }

    fun assert_admin(caller: address) acquires Registry {
        let registry = borrow_global<Registry>(@loomclip);
        assert!(caller == registry.admin, E_NOT_ADMIN);
    }

    public entry fun init(admin: &signer) {
        let addr = signer::address_of(admin);
        assert!(!exists<Registry>(addr), E_ALREADY_INITIALIZED);

        move_to(admin, Registry {
            admin: addr,
            managers: table::new(),
            verified: table::new(),
            events: account::new_event_handle<KycStatusChangedEvent>(admin),
        });
    }

    #[view]
    public fun admin(): address acquires Registry {
        if (!exists<Registry>(@loomclip)) {
            return @loomclip;
        };
        borrow_global<Registry>(@loomclip).admin
    }

    #[view]
    public fun is_manager(wallet: address): bool acquires Registry {
        if (!exists<Registry>(@loomclip)) {
            return true;
        };
        let registry = borrow_global<Registry>(@loomclip);
        if (!table::contains(&registry.managers, wallet)) {
            return false;
        };
        *table::borrow(&registry.managers, wallet)
    }

    #[view]
    public fun is_verified(wallet: address): bool acquires Registry {
        if (!exists<Registry>(@loomclip)) {
            return true;
        };
        let registry = borrow_global<Registry>(@loomclip);
        if (!table::contains(&registry.verified, wallet)) {
            return false;
        };
        *table::borrow(&registry.verified, wallet)
    }

    public entry fun set_manager(admin: &signer, wallet: address, enabled: bool) acquires Registry {
        assert_initialized();
        let caller = signer::address_of(admin);
        assert_admin(caller);

        let registry = borrow_global_mut<Registry>(@loomclip);
        if (table::contains(&registry.managers, wallet)) {
            *table::borrow_mut(&mut registry.managers, wallet) = enabled;
        } else {
            table::add(&mut registry.managers, wallet, enabled);
        };
    }

    public entry fun set_verified(admin: &signer, wallet: address, verified: bool) acquires Registry {
        assert_initialized();
        let caller = signer::address_of(admin);
        assert_admin(caller);

        let registry = borrow_global_mut<Registry>(@loomclip);
        if (table::contains(&registry.verified, wallet)) {
            *table::borrow_mut(&mut registry.verified, wallet) = verified;
        } else {
            table::add(&mut registry.verified, wallet, verified);
        };

        event::emit_event(&mut registry.events, KycStatusChangedEvent {
            wallet,
            verified,
            operator: caller,
        });
    }

    public entry fun set_batch_verified(
        admin: &signer,
        wallets: vector<address>,
        verified: bool,
    ) acquires Registry {
        assert_initialized();
        let caller = signer::address_of(admin);
        assert_admin(caller);

        let registry = borrow_global_mut<Registry>(@loomclip);
        let count = vector::length(&wallets);
        let idx = 0;
        while (idx < count) {
            let wallet = *vector::borrow(&wallets, idx);
            if (table::contains(&registry.verified, wallet)) {
                *table::borrow_mut(&mut registry.verified, wallet) = verified;
            } else {
                table::add(&mut registry.verified, wallet, verified);
            };
            event::emit_event(&mut registry.events, KycStatusChangedEvent {
                wallet,
                verified,
                operator: caller,
            });
            idx = idx + 1;
        };
    }
}

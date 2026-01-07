module loomclip::boost_pass {
    use aptos_framework::account;
    use aptos_framework::event;
    use aptos_std::table::{Self, Table};
    use std::signer;
    use std::vector;

    const E_ALREADY_INITIALIZED: u64 = 1;
    const E_NOT_INITIALIZED: u64 = 2;
    const E_NOT_MANAGER: u64 = 3;
    const E_INVALID_EPOCH: u64 = 4;
    const E_NOT_ELIGIBLE: u64 = 5;
    const E_ALREADY_CLAIMED: u64 = 6;
    struct Key has copy, drop, store {
        epoch: u64,
        wallet: address,
    }

    struct EpochPublishedEvent has drop, store {
        epoch: u64,
        wallet_count: u64,
    }

    struct ClaimedEvent has drop, store {
        epoch: u64,
        wallet: address,
    }

    struct State has key {
        admin: address,
        manager: address,
        current_epoch: u64,
        eligible: Table<Key, bool>,
        claimed: Table<Key, bool>,
        published: event::EventHandle<EpochPublishedEvent>,
        claims: event::EventHandle<ClaimedEvent>,
    }

    fun assert_initialized() {
        assert!(exists<State>(@loomclip), E_NOT_INITIALIZED);
    }

    public entry fun init(admin: &signer) {
        let addr = signer::address_of(admin);
        assert!(!exists<State>(addr), E_ALREADY_INITIALIZED);

        move_to(admin, State {
            admin: addr,
            manager: addr,
            current_epoch: 0,
            eligible: table::new(),
            claimed: table::new(),
            published: account::new_event_handle<EpochPublishedEvent>(admin),
            claims: account::new_event_handle<ClaimedEvent>(admin),
        });
    }

    public entry fun set_manager(admin: &signer, manager: address) acquires State {
        assert_initialized();
        let s = borrow_global_mut<State>(@loomclip);
        assert!(signer::address_of(admin) == s.admin, E_NOT_MANAGER);
        s.manager = manager;
    }

    public entry fun publish_epoch(
        manager: &signer,
        epoch: u64,
        wallets: vector<address>,
    ) acquires State {
        assert_initialized();
        let s = borrow_global_mut<State>(@loomclip);
        assert!(signer::address_of(manager) == s.manager, E_NOT_MANAGER);
        assert!(epoch > s.current_epoch, E_INVALID_EPOCH);

        s.current_epoch = epoch;

        let i = 0;
        while (i < vector::length(&wallets)) {
            let w = *vector::borrow(&wallets, i);
            let k = Key { epoch, wallet: w };

            if (table::contains(&s.eligible, k)) {
                *table::borrow_mut(&mut s.eligible, k) = true;
            } else {
                table::add(&mut s.eligible, k, true);
            };

            i = i + 1;
        };

        event::emit_event(&mut s.published, EpochPublishedEvent {
            epoch,
            wallet_count: vector::length(&wallets),
        });
    }

    public entry fun claim(user: &signer, epoch: u64) acquires State {
        assert_initialized();
        let s = borrow_global_mut<State>(@loomclip);
        let w = signer::address_of(user);

        let k = Key { epoch, wallet: w };
        if (!table::contains(&s.eligible, k) || !*table::borrow(&s.eligible, k)) {
            abort E_NOT_ELIGIBLE;
        };
        if (table::contains(&s.claimed, k) && *table::borrow(&s.claimed, k)) {
            abort E_ALREADY_CLAIMED;
        };

        if (table::contains(&s.claimed, k)) {
            *table::borrow_mut(&mut s.claimed, k) = true;
        } else {
            table::add(&mut s.claimed, k, true);
        };

        event::emit_event(&mut s.claims, ClaimedEvent { epoch, wallet: w });
    }

    #[view]
    public fun current_epoch(): u64 acquires State {
        assert_initialized();
        borrow_global<State>(@loomclip).current_epoch
    }

    #[view]
    public fun is_eligible(epoch: u64, wallet: address): bool acquires State {
        if (!exists<State>(@loomclip)) {
            return false;
        };
        let s = borrow_global<State>(@loomclip);
        let k = Key { epoch, wallet };
        if (!table::contains(&s.eligible, k)) {
            return false;
        };
        *table::borrow(&s.eligible, k)
    }

    #[view]
    public fun has_claimed(epoch: u64, wallet: address): bool acquires State {
        if (!exists<State>(@loomclip)) {
            return false;
        };
        let s = borrow_global<State>(@loomclip);
        let k = Key { epoch, wallet };
        if (!table::contains(&s.claimed, k)) {
            return false;
        };
        *table::borrow(&s.claimed, k)
    }
}

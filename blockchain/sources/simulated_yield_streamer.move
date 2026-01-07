module loomclip::simulated_yield_streamer {
    use aptos_framework::account;
    use aptos_framework::coin;
    use aptos_framework::event;
    use aptos_framework::timestamp;
    use std::signer;

    use loomclip::yield_vault;

    const E_ALREADY_INITIALIZED: u64 = 1;
    const E_NOT_INITIALIZED: u64 = 2;
    const E_NOT_OWNER: u64 = 3;
    const E_INVALID_AMOUNT: u64 = 4;

    struct YieldDrippedEvent has drop, store {
        amount: u64,
        at_secs: u64,
        caller: address,
    }

    struct RateUpdatedEvent has drop, store {
        previous_rate: u64,
        new_rate: u64,
    }

    struct State<phantom CoinType> has key {
        owner: address,
        rate_per_second: u64,
        last_drip_secs: u64,
        balance: coin::Coin<CoinType>,
        drips: event::EventHandle<YieldDrippedEvent>,
        rates: event::EventHandle<RateUpdatedEvent>,
    }

    fun assert_initialized<CoinType>() {
        assert!(exists<State<CoinType>>(@loomclip), E_NOT_INITIALIZED);
    }

    public entry fun init<CoinType>(owner: &signer, rate_per_second: u64) {
        let addr = signer::address_of(owner);
        assert!(!exists<State<CoinType>>(addr), E_ALREADY_INITIALIZED);

        move_to(owner, State<CoinType> {
            owner: addr,
            rate_per_second,
            last_drip_secs: timestamp::now_seconds(),
            balance: coin::zero<CoinType>(),
            drips: account::new_event_handle<YieldDrippedEvent>(owner),
            rates: account::new_event_handle<RateUpdatedEvent>(owner),
        });
    }

    public entry fun fund<CoinType>(user: &signer, amount: u64) acquires State {
        assert!(amount > 0, E_INVALID_AMOUNT);
        assert_initialized<CoinType>();
        let s = borrow_global_mut<State<CoinType>>(@loomclip);
        let payment = coin::withdraw<CoinType>(user, amount);
        coin::merge(&mut s.balance, payment);
    }

    public entry fun set_rate<CoinType>(owner: &signer, new_rate: u64) acquires State {
        assert_initialized<CoinType>();
        let s = borrow_global_mut<State<CoinType>>(@loomclip);
        assert!(signer::address_of(owner) == s.owner, E_NOT_OWNER);
        let prev = s.rate_per_second;
        s.rate_per_second = new_rate;
        event::emit_event(&mut s.rates, RateUpdatedEvent { previous_rate: prev, new_rate });
    }

    #[view]
    public fun pending_yield<CoinType>(): u64 acquires State {
        if (!exists<State<CoinType>>(@loomclip)) {
            return 0;
        };
        let s = borrow_global<State<CoinType>>(@loomclip);
        if (s.rate_per_second == 0) {
            return 0;
        };
        let now = timestamp::now_seconds();
        if (now <= s.last_drip_secs) {
            return 0;
        };

        let elapsed = now - s.last_drip_secs;
        let owed = s.rate_per_second * elapsed;
        let bal = coin::value(&s.balance);
        if (owed > bal) {
            bal
        } else {
            owed
        }
    }

    public entry fun drip<CoinType>(caller: &signer) acquires State {
        assert_initialized<CoinType>();
        let amount = pending_yield<CoinType>();
        let s = borrow_global_mut<State<CoinType>>(@loomclip);
        let now = timestamp::now_seconds();

        s.last_drip_secs = now;

        if (amount > 0) {
            let payout = coin::extract(&mut s.balance, amount);
            yield_vault::donate_from_coin<CoinType>(signer::address_of(caller), payout);
        };

        event::emit_event(&mut s.drips, YieldDrippedEvent {
            amount,
            at_secs: now,
            caller: signer::address_of(caller),
        });
    }
}

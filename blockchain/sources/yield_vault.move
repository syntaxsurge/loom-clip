module loomclip::yield_vault {
    use aptos_framework::account;
    use aptos_framework::coin;
    use aptos_framework::event;
    use aptos_std::table::{Self, Table};
    use std::signer;

    friend loomclip::sponsor_hub;
    friend loomclip::simulated_yield_streamer;

    const E_ALREADY_INITIALIZED: u64 = 1;
    const E_NOT_INITIALIZED: u64 = 2;
    const E_INSUFFICIENT_SHARES: u64 = 4;
    const E_NOT_MANAGER: u64 = 5;
    const E_INVALID_AMOUNT: u64 = 6;
    const E_INSUFFICIENT_ASSETS: u64 = 7;

    struct DepositEvent has drop, store {
        depositor: address,
        receiver: address,
        assets: u64,
        shares: u128,
    }

    struct WithdrawEvent has drop, store {
        owner: address,
        receiver: address,
        assets: u64,
        shares: u128,
    }

    struct YieldDonatedEvent has drop, store {
        donor: address,
        assets: u64,
    }

    struct Vault<phantom CoinType> has key {
        manager: address,
        total_assets: coin::Coin<CoinType>,
        total_shares: u128,
        shares: Table<address, u128>,
        deposits: event::EventHandle<DepositEvent>,
        withdrawals: event::EventHandle<WithdrawEvent>,
        yields: event::EventHandle<YieldDonatedEvent>,
    }

    fun share_balance<CoinType>(v: &Vault<CoinType>, owner: address): u128 {
        if (!table::contains(&v.shares, owner)) {
            return 0;
        };
        *table::borrow(&v.shares, owner)
    }

    fun set_share_balance<CoinType>(v: &mut Vault<CoinType>, owner: address, new_balance: u128) {
        if (table::contains(&v.shares, owner)) {
            *table::borrow_mut(&mut v.shares, owner) = new_balance;
        } else {
            table::add(&mut v.shares, owner, new_balance);
        };
    }

    fun total_assets_u64<CoinType>(v: &Vault<CoinType>): u64 {
        coin::value(&v.total_assets)
    }

    fun calc_shares_to_mint<CoinType>(v: &Vault<CoinType>, assets: u64): u128 {
        if (v.total_shares == 0) {
            return assets as u128;
        };
        let ta = total_assets_u64(v);
        if (ta == 0) {
            return assets as u128;
        };
        ((assets as u128) * v.total_shares) / (ta as u128)
    }

    fun calc_shares_to_burn<CoinType>(v: &Vault<CoinType>, assets: u64): u128 {
        if (v.total_shares == 0) {
            return 0;
        };
        let ta = total_assets_u64(v);
        if (ta == 0) {
            return 0;
        };
        ((assets as u128) * v.total_shares) / (ta as u128)
    }

    public entry fun init<CoinType>(admin: &signer) {
        let addr = signer::address_of(admin);
        assert!(!exists<Vault<CoinType>>(addr), E_ALREADY_INITIALIZED);

        move_to(admin, Vault<CoinType> {
            manager: addr,
            total_assets: coin::zero<CoinType>(),
            total_shares: 0,
            shares: table::new(),
            deposits: account::new_event_handle<DepositEvent>(admin),
            withdrawals: account::new_event_handle<WithdrawEvent>(admin),
            yields: account::new_event_handle<YieldDonatedEvent>(admin),
        });
    }

    public entry fun deposit<CoinType>(user: &signer, receiver: address, assets: u64)
    acquires Vault {
        assert!(assets > 0, E_INVALID_AMOUNT);
        assert!(exists<Vault<CoinType>>(@loomclip), E_NOT_INITIALIZED);

        let v = borrow_global_mut<Vault<CoinType>>(@loomclip);
        let shares = calc_shares_to_mint(v, assets);

        let payment = coin::withdraw<CoinType>(user, assets);
        coin::merge(&mut v.total_assets, payment);

        let prev = share_balance(v, receiver);
        set_share_balance(v, receiver, prev + shares);
        v.total_shares = v.total_shares + shares;

        event::emit_event(&mut v.deposits, DepositEvent {
            depositor: signer::address_of(user),
            receiver,
            assets,
            shares,
        });
    }

    public entry fun withdraw<CoinType>(user: &signer, receiver: address, assets: u64)
    acquires Vault {
        assert!(assets > 0, E_INVALID_AMOUNT);
        assert!(exists<Vault<CoinType>>(@loomclip), E_NOT_INITIALIZED);

        let v = borrow_global_mut<Vault<CoinType>>(@loomclip);
        let owner = signer::address_of(user);
        let total_assets = total_assets_u64(v);
        assert!(total_assets >= assets, E_INSUFFICIENT_ASSETS);

        let shares = calc_shares_to_burn(v, assets);
        assert!(shares > 0, E_INSUFFICIENT_SHARES);

        let prev = share_balance(v, owner);
        assert!(prev >= shares, E_INSUFFICIENT_SHARES);

        set_share_balance(v, owner, prev - shares);
        v.total_shares = v.total_shares - shares;

        let payout = coin::extract(&mut v.total_assets, assets);
        coin::deposit<CoinType>(receiver, payout);

        event::emit_event(&mut v.withdrawals, WithdrawEvent {
            owner,
            receiver,
            assets,
            shares,
        });
    }

    public entry fun donate_yield<CoinType>(manager: &signer, assets: u64)
    acquires Vault {
        assert!(assets > 0, E_INVALID_AMOUNT);
        assert!(exists<Vault<CoinType>>(@loomclip), E_NOT_INITIALIZED);

        let v = borrow_global_mut<Vault<CoinType>>(@loomclip);
        let caller = signer::address_of(manager);
        assert!(caller == v.manager, E_NOT_MANAGER);

        let payment = coin::withdraw<CoinType>(manager, assets);
        coin::merge(&mut v.total_assets, payment);

        event::emit_event(&mut v.yields, YieldDonatedEvent { donor: caller, assets });
    }

    public(friend) fun donate_from_coin<CoinType>(donor: address, payment: coin::Coin<CoinType>)
    acquires Vault {
        assert!(exists<Vault<CoinType>>(@loomclip), E_NOT_INITIALIZED);
        let amount = coin::value(&payment);
        if (amount == 0) {
            coin::destroy_zero(payment);
            return;
        };

        let v = borrow_global_mut<Vault<CoinType>>(@loomclip);
        coin::merge(&mut v.total_assets, payment);
        event::emit_event(&mut v.yields, YieldDonatedEvent { donor, assets: amount });
    }

    #[view]
    public fun total_assets<CoinType>(): u64 acquires Vault {
        if (!exists<Vault<CoinType>>(@loomclip)) {
            return 0;
        };
        total_assets_u64(borrow_global<Vault<CoinType>>(@loomclip))
    }

    #[view]
    public fun total_shares<CoinType>(): u128 acquires Vault {
        if (!exists<Vault<CoinType>>(@loomclip)) {
            return 0;
        };
        borrow_global<Vault<CoinType>>(@loomclip).total_shares
    }

    #[view]
    public fun shares_of<CoinType>(owner: address): u128 acquires Vault {
        if (!exists<Vault<CoinType>>(@loomclip)) {
            return 0;
        };
        share_balance(borrow_global<Vault<CoinType>>(@loomclip), owner)
    }
}

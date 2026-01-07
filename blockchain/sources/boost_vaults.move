module loomclip::boost_vaults {
    use aptos_framework::account;
    use aptos_framework::coin;
    use aptos_framework::event;
    use aptos_std::table::{Self, Table};
    use std::signer;

    friend loomclip::sponsor_hub;

    const E_ALREADY_INITIALIZED: u64 = 1;
    const E_NOT_INITIALIZED: u64 = 2;
    const E_NOT_ADMIN: u64 = 3;
    const E_VAULT_EXISTS: u64 = 5;
    const E_VAULT_MISSING: u64 = 6;
    const E_INVALID_BPS: u64 = 7;
    const E_INSUFFICIENT_SHARES: u64 = 8;
    const E_INVALID_AMOUNT: u64 = 9;

    struct VaultCreatedEvent has drop, store {
        creator: address,
    }

    struct BoostDepositEvent has drop, store {
        creator: address,
        depositor: address,
        receiver: address,
        assets: u64,
        shares: u128,
    }

    struct BoostWithdrawEvent has drop, store {
        creator: address,
        owner: address,
        receiver: address,
        assets: u64,
        shares: u128,
    }

    struct YieldDonatedEvent has drop, store {
        creator: address,
        donor: address,
        assets_in: u64,
        creator_paid: u64,
        retained: u64,
    }

    struct BoostVault<phantom CoinType> has store {
        creator: address,
        creator_cut_bps: u64,
        total_assets: coin::Coin<CoinType>,
        total_shares: u128,
        shares: Table<address, u128>,
    }

    struct Factory<phantom CoinType> has key {
        admin: address,
        creator_cut_bps: u64,
        vaults: Table<address, BoostVault<CoinType>>,
        vault_created: event::EventHandle<VaultCreatedEvent>,
        deposits: event::EventHandle<BoostDepositEvent>,
        withdrawals: event::EventHandle<BoostWithdrawEvent>,
        yields: event::EventHandle<YieldDonatedEvent>,
    }

    fun assert_initialized<CoinType>() {
        assert!(exists<Factory<CoinType>>(@loomclip), E_NOT_INITIALIZED);
    }

    fun assert_admin<CoinType>(f: &Factory<CoinType>, caller: address) {
        assert!(caller == f.admin, E_NOT_ADMIN);
    }

    fun vault_mut<CoinType>(f: &mut Factory<CoinType>, creator: address): &mut BoostVault<CoinType> {
        assert!(table::contains(&f.vaults, creator), E_VAULT_MISSING);
        table::borrow_mut(&mut f.vaults, creator)
    }

    fun share_balance<CoinType>(v: &BoostVault<CoinType>, owner: address): u128 {
        if (!table::contains(&v.shares, owner)) {
            return 0;
        };
        *table::borrow(&v.shares, owner)
    }

    fun set_share_balance<CoinType>(v: &mut BoostVault<CoinType>, owner: address, new_balance: u128) {
        if (table::contains(&v.shares, owner)) {
            *table::borrow_mut(&mut v.shares, owner) = new_balance;
        } else {
            table::add(&mut v.shares, owner, new_balance);
        };
    }

    fun total_assets_u64<CoinType>(v: &BoostVault<CoinType>): u64 {
        coin::value(&v.total_assets)
    }

    fun calc_shares_to_mint<CoinType>(v: &BoostVault<CoinType>, assets: u64): u128 {
        if (v.total_shares == 0) {
            return assets as u128;
        };
        let ta = total_assets_u64(v);
        if (ta == 0) {
            return assets as u128;
        };
        ((assets as u128) * v.total_shares) / (ta as u128)
    }

    fun calc_shares_to_burn<CoinType>(v: &BoostVault<CoinType>, assets: u64): u128 {
        if (v.total_shares == 0) {
            return 0;
        };
        let ta = total_assets_u64(v);
        if (ta == 0) {
            return 0;
        };
        ((assets as u128) * v.total_shares) / (ta as u128)
    }

    public entry fun init<CoinType>(admin: &signer, creator_cut_bps: u64) {
        let addr = signer::address_of(admin);
        assert!(!exists<Factory<CoinType>>(addr), E_ALREADY_INITIALIZED);
        assert!(creator_cut_bps <= 10_000, E_INVALID_BPS);

        move_to(admin, Factory<CoinType> {
            admin: addr,
            creator_cut_bps,
            vaults: table::new(),
            vault_created: account::new_event_handle<VaultCreatedEvent>(admin),
            deposits: account::new_event_handle<BoostDepositEvent>(admin),
            withdrawals: account::new_event_handle<BoostWithdrawEvent>(admin),
            yields: account::new_event_handle<YieldDonatedEvent>(admin),
        });
    }

    public entry fun create_vault<CoinType>(admin: &signer, creator: address) acquires Factory {
        assert_initialized<CoinType>();

        let f = borrow_global_mut<Factory<CoinType>>(@loomclip);
        assert_admin(f, signer::address_of(admin));
        assert!(!table::contains(&f.vaults, creator), E_VAULT_EXISTS);

        let v = BoostVault<CoinType> {
            creator,
            creator_cut_bps: f.creator_cut_bps,
            total_assets: coin::zero<CoinType>(),
            total_shares: 0,
            shares: table::new(),
        };

        table::add(&mut f.vaults, creator, v);
        event::emit_event(&mut f.vault_created, VaultCreatedEvent { creator });
    }

    public entry fun deposit<CoinType>(
        user: &signer,
        creator: address,
        receiver: address,
        assets: u64,
    ) acquires Factory {
        assert!(assets > 0, E_INVALID_AMOUNT);
        assert_initialized<CoinType>();
        let depositor = signer::address_of(user);

        let payment = coin::withdraw<CoinType>(user, assets);
        deposit_from_coin<CoinType>(creator, receiver, depositor, payment);
    }

    public entry fun withdraw<CoinType>(
        user: &signer,
        creator: address,
        receiver: address,
        assets: u64,
    ) acquires Factory {
        assert!(assets > 0, E_INVALID_AMOUNT);
        assert_initialized<CoinType>();
        let owner = signer::address_of(user);

        let f = borrow_global_mut<Factory<CoinType>>(@loomclip);
        let v = vault_mut(f, creator);

        let shares = calc_shares_to_burn(v, assets);
        assert!(shares > 0, E_INSUFFICIENT_SHARES);

        let prev = share_balance(v, owner);
        assert!(prev >= shares, E_INSUFFICIENT_SHARES);

        set_share_balance(v, owner, prev - shares);
        v.total_shares = v.total_shares - shares;

        let payout = coin::extract(&mut v.total_assets, assets);
        coin::deposit<CoinType>(receiver, payout);

        event::emit_event(&mut f.withdrawals, BoostWithdrawEvent {
            creator,
            owner,
            receiver,
            assets,
            shares,
        });
    }

    public entry fun donate_yield<CoinType>(admin: &signer, creator: address, assets: u64)
    acquires Factory {
        assert!(assets > 0, E_INVALID_AMOUNT);
        assert_initialized<CoinType>();

        let f = borrow_global_mut<Factory<CoinType>>(@loomclip);
        assert_admin(f, signer::address_of(admin));
        let v = vault_mut(f, creator);

        let payment = coin::withdraw<CoinType>(admin, assets);

        let creator_paid = (assets * v.creator_cut_bps) / 10_000;
        let retained = assets - creator_paid;

        if (creator_paid > 0) {
            let pay = coin::extract(&mut payment, creator_paid);
            coin::deposit<CoinType>(creator, pay);
        };
        coin::merge(&mut v.total_assets, payment);

        event::emit_event(&mut f.yields, YieldDonatedEvent {
            creator,
            donor: signer::address_of(admin),
            assets_in: assets,
            creator_paid,
            retained,
        });
    }

    public(friend) fun deposit_from_coin<CoinType>(
        creator: address,
        receiver: address,
        depositor: address,
        payment: coin::Coin<CoinType>,
    ) acquires Factory {
        assert_initialized<CoinType>();
        let assets = coin::value(&payment);
        if (assets == 0) {
            coin::destroy_zero(payment);
            return;
        };

        let f = borrow_global_mut<Factory<CoinType>>(@loomclip);
        let v = vault_mut(f, creator);
        let shares = calc_shares_to_mint(v, assets);

        coin::merge(&mut v.total_assets, payment);

        let prev = share_balance(v, receiver);
        set_share_balance(v, receiver, prev + shares);
        v.total_shares = v.total_shares + shares;

        event::emit_event(&mut f.deposits, BoostDepositEvent {
            creator,
            depositor,
            receiver,
            assets,
            shares,
        });
    }

    #[view]
    public fun vault_exists<CoinType>(creator: address): bool acquires Factory {
        if (!exists<Factory<CoinType>>(@loomclip)) {
            return false;
        };
        let f = borrow_global<Factory<CoinType>>(@loomclip);
        table::contains(&f.vaults, creator)
    }

    #[view]
    public fun shares_of<CoinType>(creator: address, owner: address): u128 acquires Factory {
        if (!exists<Factory<CoinType>>(@loomclip)) {
            return 0;
        };
        let f = borrow_global<Factory<CoinType>>(@loomclip);
        if (!table::contains(&f.vaults, creator)) {
            return 0;
        };
        let v = table::borrow(&f.vaults, creator);
        share_balance(v, owner)
    }

    #[view]
    public fun total_assets<CoinType>(creator: address): u64 acquires Factory {
        if (!exists<Factory<CoinType>>(@loomclip)) {
            return 0;
        };
        let f = borrow_global<Factory<CoinType>>(@loomclip);
        if (!table::contains(&f.vaults, creator)) {
            return 0;
        };
        let v = table::borrow(&f.vaults, creator);
        total_assets_u64(v)
    }
}

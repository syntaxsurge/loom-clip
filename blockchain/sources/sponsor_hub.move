module loomclip::sponsor_hub {
    use aptos_framework::account;
    use aptos_framework::coin;
    use aptos_framework::event;
    use aptos_framework::timestamp;
    use std::signer;

    use loomclip::boost_vaults;
    use loomclip::invoice_receipts;
    use loomclip::yield_vault;

    const E_ALREADY_INITIALIZED: u64 = 1;
    const E_NOT_INITIALIZED: u64 = 2;
    const E_NOT_ADMIN: u64 = 3;
    const E_INVALID_BPS: u64 = 4;
    const E_INVALID_AMOUNT: u64 = 5;
    struct ClipSponsoredEvent has drop, store {
        campaign_id: u64,
        receipt_token_id: u64,
        sponsor: address,
        creator: address,
        amount: u64,
        protocol_fee: u64,
    }

    struct Hub has key {
        admin: address,
        protocol_fee_bps: u64,
        next_campaign_id: u64,
        events: event::EventHandle<ClipSponsoredEvent>,
    }

    public entry fun init(admin: &signer, protocol_fee_bps: u64) {
        let addr = signer::address_of(admin);
        assert!(!exists<Hub>(addr), E_ALREADY_INITIALIZED);
        assert!(protocol_fee_bps <= 10_000, E_INVALID_BPS);

        move_to(admin, Hub {
            admin: addr,
            protocol_fee_bps,
            next_campaign_id: 1,
            events: account::new_event_handle<ClipSponsoredEvent>(admin),
        });
    }

    fun assert_initialized() {
        assert!(exists<Hub>(@loomclip), E_NOT_INITIALIZED);
    }

    fun assert_admin(hub: &Hub, caller: address) {
        assert!(caller == hub.admin, E_NOT_ADMIN);
    }

    public entry fun set_protocol_fee_bps(admin: &signer, protocol_fee_bps: u64) acquires Hub {
        assert_initialized();
        assert!(protocol_fee_bps <= 10_000, E_INVALID_BPS);
        let hub = borrow_global_mut<Hub>(@loomclip);
        assert_admin(hub, signer::address_of(admin));
        hub.protocol_fee_bps = protocol_fee_bps;
    }

    public entry fun sponsor_clip<CoinType>(
        sponsor: &signer,
        creator: address,
        post_id_hash: vector<u8>,
        terms_hash: vector<u8>,
        amount: u64,
    ) acquires Hub {
        assert_initialized();
        assert!(amount > 0, E_INVALID_AMOUNT);

        let hub = borrow_global_mut<Hub>(@loomclip);
        let sponsor_addr = signer::address_of(sponsor);

        let payment = coin::withdraw<CoinType>(sponsor, amount);

        let fee = (amount * hub.protocol_fee_bps) / 10_000;
        let payout = amount - fee;

        if (fee > 0) {
            let fee_coin = coin::extract(&mut payment, fee);
            yield_vault::donate_from_coin<CoinType>(sponsor_addr, fee_coin);
        };

        if (payout > 0) {
            boost_vaults::deposit_from_coin<CoinType>(
                creator,
                creator,
                sponsor_addr,
                payment,
            );
        } else {
            coin::destroy_zero(payment);
        };

        let campaign_id = hub.next_campaign_id;
        hub.next_campaign_id = hub.next_campaign_id + 1;

        let receipt = invoice_receipts::new_receipt(
            campaign_id,
            terms_hash,
            post_id_hash,
            sponsor_addr,
            creator,
            amount,
            fee,
            timestamp::now_seconds(),
        );

        let token_id = invoice_receipts::mint_receipt(sponsor_addr, receipt);

        event::emit_event(&mut hub.events, ClipSponsoredEvent {
            campaign_id,
            receipt_token_id: token_id,
            sponsor: sponsor_addr,
            creator,
            amount,
            protocol_fee: fee,
        });
    }
}

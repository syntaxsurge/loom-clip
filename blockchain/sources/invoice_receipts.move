module loomclip::invoice_receipts {
    use aptos_framework::account;
    use aptos_framework::event;
    use aptos_std::table::{Self, Table};
    use std::signer;

    friend loomclip::sponsor_hub;

    const E_ALREADY_INITIALIZED: u64 = 1;
    const E_NOT_INITIALIZED: u64 = 2;
    const E_INVALID_RECIPIENT: u64 = 3;
    struct Receipt has copy, drop, store {
        campaign_id: u64,
        terms_hash: vector<u8>,
        post_id_hash: vector<u8>,
        sponsor: address,
        creator: address,
        sponsor_amount: u64,
        protocol_fee: u64,
        created_at_secs: u64,
    }

    public(friend) fun new_receipt(
        campaign_id: u64,
        terms_hash: vector<u8>,
        post_id_hash: vector<u8>,
        sponsor: address,
        creator: address,
        sponsor_amount: u64,
        protocol_fee: u64,
        created_at_secs: u64,
    ): Receipt {
        Receipt {
            campaign_id,
            terms_hash,
            post_id_hash,
            sponsor,
            creator,
            sponsor_amount,
            protocol_fee,
            created_at_secs,
        }
    }

    struct ReceiptMintedEvent has drop, store {
        token_id: u64,
        sponsor: address,
        creator: address,
        campaign_id: u64,
    }

    struct State has key {
        owner: address,
        next_token_id: u64,
        owner_of: Table<u64, address>,
        receipts: Table<u64, Receipt>,
        minted: event::EventHandle<ReceiptMintedEvent>,
    }

    public entry fun init(owner: &signer) {
        let addr = signer::address_of(owner);
        assert!(!exists<State>(addr), E_ALREADY_INITIALIZED);

        move_to(owner, State {
            owner: addr,
            next_token_id: 1,
            owner_of: table::new(),
            receipts: table::new(),
            minted: account::new_event_handle<ReceiptMintedEvent>(owner),
        });
    }

    public(friend) fun mint_receipt(sponsor: address, receipt: Receipt): u64 acquires State {
        assert!(exists<State>(@loomclip), E_NOT_INITIALIZED);
        assert!(sponsor == receipt.sponsor, E_INVALID_RECIPIENT);

        let s = borrow_global_mut<State>(@loomclip);
        let token_id = s.next_token_id;
        s.next_token_id = s.next_token_id + 1;

        table::add(&mut s.owner_of, token_id, sponsor);
        table::add(&mut s.receipts, token_id, receipt);

        event::emit_event(&mut s.minted, ReceiptMintedEvent {
            token_id,
            sponsor,
            creator: receipt.creator,
            campaign_id: receipt.campaign_id,
        });

        token_id
    }

    #[view]
    public fun owner_of(token_id: u64): address acquires State {
        assert!(exists<State>(@loomclip), E_NOT_INITIALIZED);
        let s = borrow_global<State>(@loomclip);
        *table::borrow(&s.owner_of, token_id)
    }

    #[view]
    public fun get_receipt(token_id: u64): Receipt acquires State {
        assert!(exists<State>(@loomclip), E_NOT_INITIALIZED);
        let s = borrow_global<State>(@loomclip);
        *table::borrow(&s.receipts, token_id)
    }
}

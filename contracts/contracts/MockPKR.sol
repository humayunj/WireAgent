// SPDX-License-Identifier: MIT
pragma solidity ^0.8.20;

import "@openzeppelin/contracts/token/ERC20/ERC20.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/**
 * @title MockPKR
 * @notice A mock Pakistani Rupee stablecoin for WireFluid testnet.
 *         Implements EIP-3009 (transferWithAuthorization) so the x402
 *         "exact" EVM scheme can settle payments via the facilitator.
 *
 * @dev EIP-3009 lets a third party (the facilitator) submit a signed
 *      authorization to move tokens — the token holder never pays gas.
 *      This is the same standard USDC uses on Base/Ethereum.
 *
 *      For testnet: anyone can call `faucet()` to mint free PKR.
 */
contract MockPKR is ERC20, Ownable {
    // ── EIP-712 domain ──────────────────────────────────────────
    bytes32 public constant DOMAIN_TYPEHASH =
        keccak256(
            "EIP712Domain(string name,string version,uint256 chainId,address verifyingContract)"
        );

    bytes32 public constant TRANSFER_WITH_AUTHORIZATION_TYPEHASH =
        keccak256(
            "TransferWithAuthorization(address from,address to,uint256 value,uint256 validAfter,uint256 validBefore,bytes32 nonce)"
        );

    bytes32 public constant RECEIVE_WITH_AUTHORIZATION_TYPEHASH =
        keccak256(
            "ReceiveWithAuthorization(address from,address to,uint256 value,uint256 validAfter,uint256 validBefore,bytes32 nonce)"
        );

    bytes32 public constant CANCEL_AUTHORIZATION_TYPEHASH =
        keccak256("CancelAuthorization(address authorizer,bytes32 nonce)");

    bytes32 public immutable DOMAIN_SEPARATOR;

    // nonce => authorizer => bool (tracks used authorizations)
    mapping(address => mapping(bytes32 => bool)) public authorizationState;

    // ── Events (per EIP-3009) ───────────────────────────────────
    event AuthorizationUsed(address indexed authorizer, bytes32 indexed nonce);
    event AuthorizationCanceled(
        address indexed authorizer,
        bytes32 indexed nonce
    );

    // ── Testnet config ──────────────────────────────────────────
    uint256 public constant FAUCET_AMOUNT = 10000 * 1e6; // 10,000 PKR per faucet call
    mapping(address => uint256) public lastFaucetCall;
    uint256 public constant FAUCET_COOLDOWN = 60; // 60 seconds between faucet calls

    constructor() ERC20("Pakistani Rupee", "PKR") Ownable(msg.sender) {
        DOMAIN_SEPARATOR = keccak256(
            abi.encode(
                DOMAIN_TYPEHASH,
                keccak256(bytes("Pakistani Rupee")),
                keccak256(bytes("1")),
                block.chainid,
                address(this)
            )
        );

        // Mint initial supply to deployer (10M PKR)
        _mint(msg.sender, 10_000_000 * 1e6);
    }

    /**
     * @notice 6 decimals like USDC/real PKR stablecoin convention.
     */
    function decimals() public pure override returns (uint8) {
        return 6;
    }

    // ═══════════════════════════════════════════════════════════
    //  EIP-3009: transferWithAuthorization
    //  This is the function the x402 facilitator calls to settle.
    // ═══════════════════════════════════════════════════════════

    /**
     * @notice Execute a transfer from `from` to `to` using a signed
     *         authorization from `from`. The caller (facilitator) does
     *         NOT need to be `from` — they just submit the signature.
     *
     * @param from          Payer (the agent/user wallet)
     * @param to            Payee (the resource server's wallet)
     * @param value         Amount in smallest unit (6 decimals)
     * @param validAfter    Unix timestamp — auth is invalid before this
     * @param validBefore   Unix timestamp — auth is invalid after this
     * @param nonce         Unique nonce chosen by the signer
     * @param v             Signature v
     * @param r             Signature r
     * @param s             Signature s
     */
    function transferWithAuthorization(
        address from,
        address to,
        uint256 value,
        uint256 validAfter,
        uint256 validBefore,
        bytes32 nonce,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external {
        require(block.timestamp > validAfter, "PKR: auth not yet valid");
        require(block.timestamp < validBefore, "PKR: auth expired");
        require(!authorizationState[from][nonce], "PKR: auth already used");

        bytes32 structHash = keccak256(
            abi.encode(
                TRANSFER_WITH_AUTHORIZATION_TYPEHASH,
                from,
                to,
                value,
                validAfter,
                validBefore,
                nonce
            )
        );

        bytes32 digest = keccak256(
            abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR, structHash)
        );

        address signer = ecrecover(digest, v, r, s);
        require(
            signer != address(0) && signer == from,
            "PKR: invalid signature"
        );

        authorizationState[from][nonce] = true;
        emit AuthorizationUsed(from, nonce);

        _transfer(from, to, value);
    }

    /**
     * @notice Same as transferWithAuthorization but requires caller == `to`.
     *         Useful for pull-payment patterns.
     */
    function receiveWithAuthorization(
        address from,
        address to,
        uint256 value,
        uint256 validAfter,
        uint256 validBefore,
        bytes32 nonce,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external {
        require(msg.sender == to, "PKR: caller must be payee");
        require(block.timestamp > validAfter, "PKR: auth not yet valid");
        require(block.timestamp < validBefore, "PKR: auth expired");
        require(!authorizationState[from][nonce], "PKR: auth already used");

        bytes32 structHash = keccak256(
            abi.encode(
                RECEIVE_WITH_AUTHORIZATION_TYPEHASH,
                from,
                to,
                value,
                validAfter,
                validBefore,
                nonce
            )
        );

        bytes32 digest = keccak256(
            abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR, structHash)
        );

        address signer = ecrecover(digest, v, r, s);
        require(
            signer != address(0) && signer == from,
            "PKR: invalid signature"
        );

        authorizationState[from][nonce] = true;
        emit AuthorizationUsed(from, nonce);

        _transfer(from, to, value);
    }

    /**
     * @notice Cancel an authorization before it's used.
     *         Only the authorizer can cancel their own nonce.
     */
    function cancelAuthorization(
        address authorizer,
        bytes32 nonce,
        uint8 v,
        bytes32 r,
        bytes32 s
    ) external {
        require(
            !authorizationState[authorizer][nonce],
            "PKR: auth already used"
        );

        bytes32 structHash = keccak256(
            abi.encode(CANCEL_AUTHORIZATION_TYPEHASH, authorizer, nonce)
        );

        bytes32 digest = keccak256(
            abi.encodePacked("\x19\x01", DOMAIN_SEPARATOR, structHash)
        );

        address signer = ecrecover(digest, v, r, s);
        require(
            signer != address(0) && signer == authorizer,
            "PKR: invalid signature"
        );

        authorizationState[authorizer][nonce] = true;
        emit AuthorizationCanceled(authorizer, nonce);
    }

    // ═══════════════════════════════════════════════════════════
    //  Testnet helpers
    // ═══════════════════════════════════════════════════════════

    /**
     * @notice Free PKR for testnet. 100,000 PKR per call, 60s cooldown.
     */
    function faucet() external {
        require(
            block.timestamp >= lastFaucetCall[msg.sender] + FAUCET_COOLDOWN,
            "PKR: faucet cooldown"
        );
        lastFaucetCall[msg.sender] = block.timestamp;
        _mint(msg.sender, FAUCET_AMOUNT);
    }

    /**
     * @notice Owner can mint to any address (for initial distribution).
     */
    function mint(address to, uint256 amount) external onlyOwner {
        _mint(to, amount);
    }
}

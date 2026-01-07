"use client";

import Link from "next/link";
import { debounce } from "debounce";
import { usePathname } from "next/navigation";
import { useRouter } from "nextjs-toploader/app";
import { BiChevronDown, BiSearch, BiUser } from "react-icons/bi";
import { AiOutlineCopy, AiOutlinePlus } from "react-icons/ai";
import { FiCheck, FiLogOut, FiSettings } from "react-icons/fi";
import { useEffect, useMemo, useState, type MouseEvent } from "react";
import { useUser } from "@/app/context/user";
import useCreateBucketUrl from "@/app/hooks/useCreateBucketUrl";
import { RandomUsers } from "@/app/types";
import useSearchProfilesByName from "@/app/hooks/useSearchProfilesByName";
import ThemeToggle from "@/components/ui/theme-toggle";
import { PrivyConnectButton } from "@/components/ui/PrivyConnectButton";
import { copyToClipboard, formatShortHash } from "@/lib/utils";
import { formatUnits } from "viem";
import { isMovementAddress } from "@/lib/movement/address";
import { movementConfig } from "@/lib/movement/config";

export default function TopNav() {
    const userContext = useUser();
    const router = useRouter();
    const pathname = usePathname();
    const [searchProfiles, setSearchProfiles] = useState<RandomUsers[]>([]);
    const [showMenu, setShowMenu] = useState<boolean>(false);
    const [showNavMenu, setShowNavMenu] = useState<boolean>(false);
    const [isCopying, setIsCopying] = useState(false);
    const [hasCopied, setHasCopied] = useState(false);
    const [walletBalance, setWalletBalance] = useState<bigint | null>(null);
    const [isBalanceLoading, setIsBalanceLoading] = useState(false);
    const profileImageUrl = useCreateBucketUrl(userContext?.user?.image || "");
    const walletAddress =
        userContext?.walletAddress ?? userContext?.user?.id ?? "";
    const displayName = userContext?.user?.name?.trim() || "Creator";
    const userHandle = userContext?.user?.username
        ? `@${userContext.user.username}`
        : walletAddress
            ? `@${formatShortHash(walletAddress)}`
            : "@unknown";

    const navSections = useMemo(
        () => {
            const sections = [
                {
                    title: "RealFi actions",
                    links: [
                        { label: "Yield vault", href: "/yield" },
                        { label: "Creators (boost)", href: "/creators" },
                        { label: "Activity feed", href: "/activity" },
                        { label: "Leaderboard", href: "/leaderboard" },
                    ],
                },
                {
                    title: "Onboarding",
                    links: [
                        { label: "Start onboarding", href: "/start" },
                    ],
                },
                {
                    title: "Creator tools",
                    links: [
                        { label: "Projects", href: "/projects" },
                        { label: "Upload", href: "/upload" },
                    ],
                },
            ];

            return sections;
        },
        [],
    );

    useEffect(() => {
        setShowMenu(false);
        setShowNavMenu(false);
    }, [pathname]);

    useEffect(() => {
        if (!hasCopied) return;
        const timer = window.setTimeout(() => setHasCopied(false), 2000);
        return () => window.clearTimeout(timer);
    }, [hasCopied]);

    useEffect(() => {
        if (!walletAddress || !isMovementAddress(walletAddress)) {
            setWalletBalance(null);
            setIsBalanceLoading(false);
            return;
        }

        let active = true;
        setIsBalanceLoading(true);
        (async () => {
            try {
                const res = await fetch(
                    `/api/movement/balance?address=${encodeURIComponent(walletAddress)}`,
                    { cache: "no-store" },
                );
                const payload = (await res.json()) as {
                    ok?: boolean;
                    balance?: string | null;
                };
                if (!active) return;
                if (!res.ok || !payload.ok) {
                    setWalletBalance(null);
                    return;
                }
                setWalletBalance(
                    payload.balance !== undefined && payload.balance !== null
                        ? BigInt(payload.balance)
                        : null,
                );
            } catch {
                if (!active) return;
                setWalletBalance(null);
            } finally {
                if (!active) return;
                setIsBalanceLoading(false);
            }
        })();

        return () => {
            active = false;
        };
    }, [walletAddress]);

    const handleSearchName = debounce(async (event: { target: { value: string } }) => {
        if (event.target.value == "") return setSearchProfiles([]);

        try {
            const result = await useSearchProfilesByName(event.target.value);
            if (result) return setSearchProfiles(result);
            setSearchProfiles([]);
        } catch (error) {
            console.log(error);
            setSearchProfiles([]);
            alert(error);
        }
    }, 500);

    const handleUploadClick = async (
        event: MouseEvent<HTMLAnchorElement>,
    ) => {
        if (!userContext?.user) {
            event.preventDefault();
            await userContext?.openConnect();
        }
    };

    const handleCopyWallet = async () => {
        if (!walletAddress || isCopying) return;
        setIsCopying(true);
        const didCopy = await copyToClipboard(walletAddress);
        setIsCopying(false);
        setHasCopied(didCopy);
    };

    const formattedBalance = useMemo(() => {
        if (walletBalance === null) return null;
        try {
            return formatUnits(walletBalance, movementConfig.assetDecimals);
        } catch {
            return null;
        }
    }, [walletBalance]);
    const balanceLabel = isBalanceLoading
        ? "Loading..."
        : formattedBalance === null
            ? "N/A"
            : `${formattedBalance} ${movementConfig.assetSymbol}`;

    return (
        <>
            <div
                id="TopNav"
                className="fixed left-0 top-0 z-30 flex h-[60px] w-full items-center border-b border-[color:var(--surface-border)] bg-[color:var(--surface-glass)] backdrop-blur"
            >
                <div className="flex items-center justify-between gap-6 w-full px-4 mx-auto max-w-[1150px]">

                    <Link href="/" className="flex items-center gap-2 shrink-0">
                        <span className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-lg bg-[color:var(--surface-raised)] shadow-sm ring-1 ring-[color:var(--surface-border)]">
                            <img
                                className="h-full w-full object-cover"
                                src="/images/loom-clip-logo.png"
                                alt="LoomClip"
                            />
                        </span>
                        <span className="text-lg font-semibold tracking-tight text-transparent bg-[image:var(--brand-gradient)] bg-clip-text">
                            LoomClip
                        </span>
                    </Link>

                    <div className="relative hidden md:flex items-center justify-end rounded-full bg-[color:var(--surface-soft)] p-1 max-w-[430px] w-full">
                            <input 
                                type="text" 
                                onChange={handleSearchName}
                                className="w-full pl-3 my-2 bg-transparent text-[15px] text-gray-900 placeholder-[#838383] focus:outline-none dark:text-white dark:placeholder-white/60"
                                placeholder="Search accounts"
                            />

                            {searchProfiles.length > 0 ?
                                <div className="absolute bg-[color:var(--surface-raised)] max-w-[910px] h-auto w-full z-20 left-0 top-12 border border-[color:var(--surface-border)] p-1">
                                    {searchProfiles.map((profile, index) => {
                                        const handle = profile?.username
                                            ? `@${profile.username}`
                                            : `@${formatShortHash(profile?.id ?? "")}`;
                                        return (
                                        <div className="p-1" key={index}>
                                            <Link 
                                                href={`/profile/${profile?.id}`}
                                                className="group flex items-center justify-between w-full cursor-pointer rounded-md p-1 px-2 text-gray-900 hover:bg-[color:var(--brand-accent)] hover:text-[color:var(--brand-ink)] dark:text-white"
                                            >
                                                <div className="flex items-center">
                                                    <img className="rounded-md" width="40" src={useCreateBucketUrl(profile?.image)} />
                                                    <div className="ml-2">
                                                        <div className="truncate font-semibold">{ profile?.name }</div>
                                                        <div className="text-xs text-gray-500 dark:text-white/60 group-hover:text-white/90">
                                                            {handle}
                                                        </div>
                                                    </div>
                                                </div>
                                            </Link>
                                        </div>
                                    )})}
                                </div>
                            : null}

                            <div className="px-3 py-1 flex items-center border-l border-l-[color:var(--surface-border)]">
                                <BiSearch color="#A1A2A7" size="22" />
                            </div>
                    </div>

                    <div className="flex items-center gap-3">
                            <div className="relative">
                                <button
                                    type="button"
                                    onClick={() => setShowNavMenu((prev) => !prev)}
                                    aria-expanded={showNavMenu}
                                    className="flex items-center gap-1 rounded-sm border border-[color:var(--surface-border)] px-3 py-[6px] text-[15px] font-semibold text-gray-900 hover:bg-[color:var(--surface-soft)] dark:text-white"
                                >
                                    Explore
                                    <BiChevronDown
                                        size={18}
                                        className={showNavMenu ? "rotate-180 transition-transform" : "transition-transform"}
                                    />
                                </button>

                                {showNavMenu ? (
                                    <div className="absolute right-0 top-[46px] w-[230px] rounded-lg border border-[color:var(--surface-border)] bg-[color:var(--surface-raised)] p-2 shadow-xl">
                                        {navSections.map((section) => (
                                            <div key={section.title} className="space-y-1 pb-2">
                                                <div className="px-2 pt-2 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-white/50">
                                                    {section.title}
                                                </div>
                                                {section.links.map((link) => (
                                                    <Link
                                                        key={link.href}
                                                        href={link.href}
                                                        className="flex w-full items-center rounded-md px-2 py-2 text-sm font-medium text-gray-800 hover:bg-gray-100 dark:text-white dark:hover:bg-white/10"
                                                        onClick={() => setShowNavMenu(false)}
                                                    >
                                                        {link.label}
                                                    </Link>
                                                ))}
                                            </div>
                                        ))}
                                    </div>
                                ) : null}
                            </div>
                            <Link
                                href="/upload"
                                onClick={handleUploadClick}
                                className="flex items-center border rounded-sm border-[color:var(--surface-border)] py-[6px] hover:bg-[color:var(--surface-soft)] pl-1.5 dark:text-white"
                            >
                                <AiOutlinePlus color="currentColor" size="22"/>
                                <span className="px-2 font-semibold text-[15px]">Upload</span>
                            </Link>

                            <ThemeToggle />

                            {userContext?.user?.id ? (
                                <div className="flex items-center">
                                    <div className="relative">
                                        <button
                                            type="button"
                                            onClick={() => setShowMenu((prev) => !prev)}
                                            aria-expanded={showMenu}
                                            aria-haspopup="menu"
                                            aria-label="Open account menu"
                                            className="mt-1 rounded-full border border-[color:var(--surface-border)] ring-1 ring-transparent transition hover:ring-[color:var(--surface-border)]"
                                        >
                                            <img
                                                className="h-[35px] w-[35px] rounded-full"
                                                src={profileImageUrl}
                                                alt={`${displayName} avatar`}
                                            />
                                        </button>

                                        {showMenu ? (
                                            <div
                                                role="menu"
                                                className="absolute right-0 top-[48px] w-[280px] rounded-2xl border border-[color:var(--surface-border)] bg-[color:var(--surface-raised)] p-3 shadow-2xl backdrop-blur"
                                            >
                                                <div className="rounded-xl border border-[color:var(--surface-border)] bg-gradient-to-br from-[color:var(--surface-raised)] to-[color:var(--surface-soft)] p-3">
                                                    <div className="flex items-center gap-3">
                                                        <div className="h-11 w-11 overflow-hidden rounded-full border border-white/70 bg-[color:var(--surface-soft)] dark:border-white/10">
                                                            <img
                                                                className="h-full w-full object-cover"
                                                                src={profileImageUrl}
                                                                alt={`${displayName} avatar`}
                                                            />
                                                        </div>
                                                        <div className="min-w-0">
                                                            <div className="truncate text-sm font-semibold text-gray-900 dark:text-white">
                                                                {displayName}
                                                            </div>
                                                            <div className="truncate text-xs text-gray-500 dark:text-white/60">
                                                                {userHandle}
                                                            </div>
                                                        </div>
                                                    </div>

                                                    <div className="mt-3 rounded-lg border border-gray-200/80 bg-white/80 px-3 py-2 dark:border-white/10 dark:bg-black/40">
                                                        <div className="flex items-center justify-between">
                                                            <span className="text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-white/50">
                                                                Wallet
                                                            </span>
                                                            <button
                                                                type="button"
                                                                onClick={() => void handleCopyWallet()}
                                                                disabled={!walletAddress || isCopying}
                                                                className="inline-flex items-center gap-1 rounded-md border border-gray-200 px-2 py-1 text-[11px] font-semibold text-gray-600 transition hover:bg-gray-100 disabled:cursor-not-allowed disabled:opacity-60 dark:border-white/10 dark:text-white/70 dark:hover:bg-white/10"
                                                                aria-label="Copy wallet address"
                                                            >
                                                                {hasCopied ? <FiCheck size={12} /> : <AiOutlineCopy size={12} />}
                                                                {hasCopied ? "Copied" : "Copy"}
                                                            </button>
                                                        </div>
                                                        <div
                                                            className="mt-1 break-all font-mono text-xs text-gray-700 dark:text-white/70"
                                                            title={walletAddress}
                                                        >
                                                            {walletAddress}
                                                        </div>
                                                        <div className="mt-2 flex items-center justify-between text-[11px] text-gray-600 dark:text-white/60">
                                                            <span className="font-semibold uppercase tracking-wide">Balance</span>
                                                            <span className="font-mono">{balanceLabel}</span>
                                                        </div>
                                                    </div>
                                                </div>

                                                <div className="mt-3 space-y-1">
                                                    <div className="px-2 pt-1 text-[11px] font-semibold uppercase tracking-wide text-gray-500 dark:text-white/50">
                                                        Account
                                                    </div>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            router.push(`/profile/${userContext?.user?.id}`)
                                                            setShowMenu(false)
                                                        }}
                                                        className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-gray-800 transition hover:bg-gray-100 dark:text-white dark:hover:bg-white/10"
                                                    >
                                                        <BiUser size={18} />
                                                        Profile
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => {
                                                            router.push("/settings")
                                                            setShowMenu(false)
                                                        }}
                                                        className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-sm font-semibold text-gray-800 transition hover:bg-gray-100 dark:text-white dark:hover:bg-white/10"
                                                    >
                                                        <FiSettings size={18} />
                                                        Settings
                                                    </button>
                                                </div>

                                                <button
                                                    type="button"
                                                    onClick={async () => {
                                                        await userContext?.logout()
                                                        setShowMenu(false)
                                                    }}
                                                    className="mt-3 flex w-full items-center gap-2 rounded-lg border-t border-gray-200 px-2 pt-3 text-sm font-semibold text-gray-800 transition hover:text-gray-900 dark:border-white/10 dark:text-white"
                                                >
                                                    <FiLogOut size={18} />
                                                    Disconnect
                                                </button>
                                            </div>
                                        ) : null}
                                    </div>
                                </div>
                            ) : (
                                <PrivyConnectButton
                                    className="h-9 rounded-md border border-[color:var(--brand-accent)] bg-[color:var(--brand-accent)] px-4 text-[15px] text-[color:var(--brand-ink)] hover:bg-[color:var(--brand-accent-strong)]"
                                    size="sm"
                                    variant="default"
                                />
                            )}
                    </div>
                </div>
            </div>
        </>
    )
}
  

import { useEffect, useMemo, useState } from "react";
import { MapContainer, TileLayer, GeoJSON, useMap } from "react-leaflet";
import "leaflet/dist/leaflet.css";

// react-leaflet's GeoJSON typing sometimes doesn't accept a `style` prop in TS for
// our usage; create an `any` alias we can render without type errors.
const GeoJSONAny = GeoJSON as unknown as any;

import { Button } from "./ui/button";
import { Card, CardContent } from "./ui/card";
import {
    Drawer,
    DrawerClose,
    DrawerContent,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
} from "./ui/drawer";

import actransit from "../actransit.json";

type RouteRecord = {
    route_id: string;
    route_short_name: string;
    route_long_name: string | null;
    route_color: string;
    route_text_color: string;
    geometry: {
        type: "MultiLineString";
        coordinates: number[][][];
    };
};

type ActransitData = {
    routes: RouteRecord[];
};

const data = actransit as ActransitData;
const routes: RouteRecord[] = data.routes || [];

const CUT_RATIO = 0.37;

type Stats = {
    totalRoutes: number;
    cutRoutes: number;
    remainingRoutes: number;
} | null;

// Playful wheel
function Wheel({ spinning }: { spinning: boolean }) {
    return (
        <div className="flex items-center justify-center py-3">
            <div
                className={`w-40 h-40 rounded-full border-[6px] border-emerald-300 bg-[conic-gradient(at_center,_#bbf7d0,_#4ade80,_#065f46,_#bbf7d0)] relative ${spinning ? "animate-spin" : ""
                    }`}
            >
                <div className="absolute -top-3 left-1/2 -translate-x-1/2 w-5 h-5 bg-white rounded-b-full shadow-xl" />
            </div>
        </div>
    );
}

// Zoom controls for the map
function MapZoomControls() {
    const map = useMap();
    return (
        <div
            style={{
                position: "absolute",
                top: 16,
                right: 16,
                zIndex: 1000,
                display: "flex",
                flexDirection: "column",
                gap: 8,
            }}
        >
            <Button
                size="sm"
                className="rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold shadow"
                onClick={() => map.setZoom(map.getZoom() + 1)}
            >
                +
            </Button>
            <Button
                size="sm"
                className="rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold shadow"
                onClick={() => map.setZoom(map.getZoom() - 1)}
            >
                –
            </Button>
        </div>
    );
}

type ControlPanelProps = {
    baselineTotalRoutes: number;
    stats: Stats;
    spinning: boolean;
    onSpin: () => void;
    onReset: () => void;
    eliminatedShortNames?: string[];
};

function ControlPanel({
    baselineTotalRoutes,
    stats,
    spinning,
    onSpin,
    onReset,
    eliminatedShortNames = [],
}: ControlPanelProps) {
    // Pick 3 eliminated routes for the gimmick line
    const [gimmick, setGimmick] = useState<string | null>(null)

    useEffect(() => {
        if (stats && eliminatedShortNames.length >= 3) {
            const shuffled = [...eliminatedShortNames].sort(() => Math.random() - 0.5);
            const picked = shuffled.slice(0, 3 + Math.floor(Math.random() * 3)); // 3-5 routes

            const dramaticPhrases = [
                `Gone: the ${picked.join(", the ")}... and ${eliminatedShortNames.length - picked.length} more.`,
                `The ${picked[0]}? Cut. The ${picked[1]}? Gone. The ${picked[2]}? History.`,
                `No more ${picked[0]}. No more ${picked[1]}. Plus ${eliminatedShortNames.length - 2} other routes... just gone.`,
                `Wave goodbye to the ${picked[0]}, ${picked[1]}, ${picked[2]} and dozens more you depend on.`,
                `The ${picked[0]} you take to work? Gone. The ${picked[1]} your neighbor needs? Cut.`,
            ];
            setGimmick(dramaticPhrases[Math.floor(Math.random() * dramaticPhrases.length)]);
        } else if (stats && eliminatedShortNames.length > 0) {
            setGimmick(`Routes eliminated: ${eliminatedShortNames.slice(0, 3).join(", ")}...`);
        } else {
            setGimmick(null);
        }
    }, [stats, eliminatedShortNames]);

    return (
        <div className="flex flex-col items-center text-center gap-2">
            {/* Heading + explainer */}
            <div>
                <h1 className="text-xl font-extrabold text-white">
                    AC Transit Cut <span className="text-emerald-300">Roulette</span>
                </h1>
                <p className="text-xs mt-1 text-emerald-100">
                    AC Transit may be forced to cut{" "}
                    <a
                        href="https://www.actransit.org/press-release/lawmakers-greenlight-senate-bill-63-funding-heads-to-next-phase"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="font-bold underline"
                    >
                        37% of service
                    </a>
                    .
                </p>
                <p className="text-emerald-100 text-xs mt-2">
                    Spin the wheel to see what that might look like on the map. Green lines show AC Transit routes, and Red shows which ones have the potential to get cut
                </p>
            </div>

            {/* Buttons - moved above the wheel */}
            <div className="flex gap-2">
                <Button
                    onClick={onSpin}
                    disabled={spinning}
                    className="rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold"
                >
                    {spinning ? "Spinning…" : "Spin!"}
                </Button>
                <Button
                    variant="outline"
                    onClick={onReset}
                    disabled={spinning}
                    className="rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-semibold"
                >
                    Reset
                </Button>
            </div>

            {/* Wheel */}
            <Wheel spinning={spinning} />

            {/* Stats + gimmick line */}
            <div className="text-sm text-emerald-100 space-y-1">
                {stats ? (
                    <p className="font-bold text-sm">
                        100,000+ daily trips. What if 40+ routes got cut?
                    </p>
                ) : (
                    <p className="italic text-emerald-200 text-xs">
                        Spin to see one possible future.
                    </p>
                )}

                {gimmick && (
                    <p className="text-xs text-emerald-200">
                        {gimmick}
                    </p>
                )}
            </div>

            {/* Learn More CTA */}
            <a
                href="https://www.seamlessbayarea.org/about-transit-regional-measure"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-block bg-white hover:bg-emerald-100 text-emerald-900 font-bold rounded-full px-4 py-1.5 mt-1 shadow-md transition-colors text-sm"
            >
                Learn More &amp; Get Involved →
            </a>

            {/* Fine print */}
            <p className="text-[0.6rem] text-emerald-200/70 leading-snug max-w-xs">
                Illustrative random 37% cut, not a formal plan.
                <br />
                Source:{" "}
                <a
                    href="https://www.actransit.org/press-release/lawmakers-greenlight-senate-bill-63-funding-heads-to-next-phase"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline"
                >
                    AC Transit Press Release
                </a>
            </p>

            {/* Footer */}
            <footer className="text-[0.6rem] text-emerald-200/70 max-w-xs">
                Powered by{" "}
                <a
                    href="https://transbaycoalition.org/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                >
                    Transbay Coalition
                </a>
                .{" "}
                Made with ❤️ by{" "}
                <a
                    href="https://samjeffs.net"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="underline underline-offset-2"
                >
                    Sam Jeffs
                </a>
                .
            </footer>
        </div>
    );
}

export default function RouteRouletteIsland() {
    const [cutRouteIds, setCutRouteIds] = useState<Set<string>>(new Set());
    const [stats, setStats] = useState<Stats>(null);
    const [isSpinning, setIsSpinning] = useState(false);
    // keep `isMobile` as null until hydrated to avoid SSR mismatch
    const [isMobile, setIsMobile] = useState<boolean | null>(null);

    useEffect(() => {
        if (typeof window === "undefined") return;

        const mq = window.matchMedia("(max-width: 767px)");
        setIsMobile(mq.matches);

        const handler = (ev: MediaQueryListEvent) => setIsMobile(ev.matches);
        if (mq.addEventListener) mq.addEventListener("change", handler);
        else if ((mq as any).addListener) (mq as any).addListener(handler);

        return () => {
            if (mq.removeEventListener) mq.removeEventListener("change", handler);
            else if ((mq as any).removeListener) (mq as any).removeListener(handler);
        };
    }, []);

    const routeFeatureCollection = useMemo(() => {
        const features = routes.map((r) => ({
            type: "Feature" as const,
            geometry: r.geometry,
            properties: {
                route_id: r.route_id,
                route_short_name: r.route_short_name,
                route_long_name: r.route_long_name,
                route_color: r.route_color,
                route_text_color: r.route_text_color,
            },
        }));
        return {
            type: "FeatureCollection" as const,
            features,
        };
    }, []);

    const baselineStats = useMemo(
        () => ({ totalRoutes: routes.length }),
        []
    );

    // 🔹 derive eliminated route short names from cutRouteIds
    const eliminatedShortNames = useMemo(() => {
        if (!cutRouteIds.size) return [];
        return routes
            .filter((r) => cutRouteIds.has(r.route_id))
            .map((r) => r.route_short_name)
            .filter(Boolean);
    }, [cutRouteIds]);

    function spinRandomCut() {
        if (!routes.length || isSpinning) return;
        setIsSpinning(true);

        setTimeout(() => {
            const all = routes.map((r) => r.route_id);
            const shuffled = [...all].sort(() => Math.random() - 0.5);

            const cutCount = Math.round(all.length * CUT_RATIO);
            const cutSet = new Set(shuffled.slice(0, cutCount));

            setCutRouteIds(cutSet);

            setStats({
                totalRoutes: all.length,
                cutRoutes: cutSet.size,
                remainingRoutes: all.length - cutSet.size,
            });

            setIsSpinning(false);
        }, 1500);
    }

    function resetNetwork() {
        setCutRouteIds(new Set());
        setStats(null);
    }

    const routeStyle = (feature: any) => {
        const id = feature.properties?.route_id as string | undefined;
        const isCut = id ? cutRouteIds.has(id) : false;

        const baseColor =
            feature.properties?.route_color && !isCut
                ? `#${feature.properties.route_color}`
                : undefined;

        return {
            color: isCut ? "#ff0000" : "#22c55e",
            weight: isCut ? 2.5 : 2.5,
            opacity: isCut ? 0.5 : 0.9,
        };
    };

    const center: [number, number] = [37.8, -122.25];

    return (
        <div className="relative w-full h-full text-emerald-50">
            {/* DESKTOP FLOATING CARD - hidden on mobile */}
            <div className="hidden md:block">
                <Card className="absolute top-4 left-4 z-[9999] w-[320px] bg-emerald-900/95 border-emerald-500 shadow-2xl backdrop-blur-md">
                    <CardContent className="p-4">
                        <ControlPanel
                            baselineTotalRoutes={baselineStats.totalRoutes}
                            stats={stats}
                            spinning={isSpinning}
                            onSpin={spinRandomCut}
                            onReset={resetNetwork}
                            eliminatedShortNames={eliminatedShortNames}
                        />
                    </CardContent>
                </Card>
            </div>

            {/* MOBILE DRAWER */}
            <div className="md:hidden">
                {/* Auto-open on xs/sm: render drawer after hydration and use defaultOpen */}
                {isMobile !== null && (
                    <Drawer defaultOpen={isMobile === true} snapPoints={[1]} activeSnapPoint={1} >
                        <DrawerTrigger asChild>
                            <Button className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[9999] rounded-full bg-emerald-400 hover:bg-emerald-300 text-emerald-950 font-bold shadow-lg px-6 py-2">
                              ^ Show ^
                            </Button>
                        </DrawerTrigger>

                        <DrawerContent className="bg-emerald-950 border-emerald-700 text-emerald-50 max-h-[90vh] flex flex-col items-center z-[10000]">
                            <DrawerHeader className="pb-0">
                                <DrawerTitle className="sr-only">
                                    AC Transit Cut Roulette
                                </DrawerTitle>
                            </DrawerHeader>

                            <div className="w-full flex-1 overflow-y-auto pb-4 flex justify-center">
                                <div className="max-w-sm w-full px-3">
                                    <ControlPanel
                                        baselineTotalRoutes={baselineStats.totalRoutes}
                                        stats={stats}
                                        spinning={isSpinning}
                                        onSpin={spinRandomCut}
                                        onReset={resetNetwork}
                                        eliminatedShortNames={eliminatedShortNames}
                                    />

                                    {/* See what this looks like button */}
                                    <DrawerClose asChild>
                                        <Button
                                            className="w-full mt-3 rounded-full bg-emerald-700 hover:bg-emerald-600 text-white font-semibold"
                                        >
                                            See what this looks like ↓
                                        </Button>
                                    </DrawerClose>
                                </div>
                            </div>
                        </DrawerContent>
                    </Drawer>
                )}
            </div>

            {/* Map behind everything */}
            { /* @ts-ignore */}
            <MapContainer center={center}
                zoom={10} // Changed from 10 to 9 for a more zoomed-out view
                className="absolute inset-0 w-full h-full"
            >
                <MapZoomControls />
                { /* @ts-ignore */}
                <TileLayer attribution='&copy; OpenStreetMap contributors' url="https://api.mapbox.com/styles/v1/mapbox/light-v11/tiles/256/{z}/{x}/{y}?access_token=pk.eyJ1IjoiY2hpbGRxdWFjayIsImEiOiJja21mNmxsYmoyend6MzNvY3gzcmd0cTVxIn0.CAIKNdp3JZdHCMuD2MGorg"
                />
                {routeFeatureCollection.features.length > 0 && (
                    <GeoJSONAny data={routeFeatureCollection as any} style={routeStyle as any} />
                )}
            </MapContainer>
         </div>
     );
 }

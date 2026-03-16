'use client';

/**
 * @component SovereignSystemTree
 * @description THE REINFORCED ARCHITECTURAL VISUALIZER [SCR-941 - DNA]
 * Protocol 16: Dumb UI. Visualizes the link between code and law.
 * Protocol 13: High-contrast Tactical Interface.
 */

import React from 'react';
import { SYSTEM_DNA, type FileDNA } from '@/lib/system-dna';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
    FileCode, ShieldCheck, Zap, Ghost, 
    Lock, AlertTriangle, Fingerprint, Activity 
} from 'lucide-react';
import { cn } from '@/lib/utils';

export function SovereignSystemTree() {
    const renderZoneIcon = (zone: string) => {
        switch(zone) {
            case 'NUCLEUS': return <Fingerprint className="h-4 w-4 text-red-500 animate-pulse" />;
            case 'ARTERY': return <Activity className="h-4 w-4 text-amber-500" />;
            case 'BORDER_GUARD': return <ShieldCheck className="h-4 w-4 text-blue-500" />;
            default: return <Zap className="h-4 w-4 text-slate-400" />;
        }
    };

    return (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 p-2 animate-in fade-in zoom-in duration-700">
            {SYSTEM_DNA.map((dna) => (
                <Card 
                    key={dna.id} 
                    className={cn(
                        "bg-zinc-900/40 border-primary/10 rounded-[2rem] overflow-hidden group hover:border-primary/40 transition-all cursor-crosshair relative",
                        dna.risk === 'CRITICAL' && "border-red-500/20"
                    )}
                >
                    <div className={cn(
                        "absolute top-0 left-0 w-1 h-full opacity-30",
                        dna.zone === 'NUCLEUS' ? "bg-red-500" : 
                        dna.zone === 'ARTERY' ? "bg-amber-500" : "bg-blue-500"
                    )} />

                    <CardContent className="p-6 space-y-4">
                        <div className="flex justify-between items-start">
                            <div className="p-3 bg-black/60 rounded-2xl border border-white/5 shadow-inner">
                                <FileCode className="h-6 w-6 text-primary group-hover:rotate-12 transition-transform" />
                            </div>
                            <div className="text-left space-y-1">
                                <Badge variant="outline" className="text-[8px] font-mono border-white/10 text-slate-500 uppercase tracking-widest">{dna.zone}</Badge>
                                <div className="flex items-center gap-1 justify-end">
                                    {dna.risk === 'CRITICAL' && <Lock className="h-3 w-3 text-red-500" />}
                                    <span className={cn(
                                        "text-[8px] font-black uppercase",
                                        dna.risk === 'CRITICAL' ? "text-red-500" : "text-emerald-500"
                                    )}>{dna.risk} RISK</span>
                                </div>
                            </div>
                        </div>

                        <div className="space-y-1">
                            <h4 className="text-sm font-black text-white uppercase tracking-tight">{dna.name}</h4>
                            <p className="text-[10px] font-mono text-muted-foreground truncate" dir="ltr">{dna.path}</p>
                        </div>

                        <div className="p-3 bg-black/40 rounded-xl border border-white/5 space-y-2">
                            <p className="text-[10px] font-bold text-slate-300 leading-relaxed text-right">{dna.description}</p>
                            <div className="flex flex-wrap gap-1 justify-end">
                                {dna.laws.map((law, i) => (
                                    <Badge key={i} className="bg-primary/10 text-primary border-primary/20 text-[7px] font-black h-4 px-1.5 uppercase">
                                        {law}
                                    </Badge>
                                ))}
                            </div>
                        </div>

                        <div className="pt-2 flex justify-between items-center border-t border-white/5">
                            <span className="text-[8px] font-black text-slate-600 uppercase tracking-[0.2em]">Sovereign Artifact</span>
                            {renderZoneIcon(dna.zone)}
                        </div>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
}

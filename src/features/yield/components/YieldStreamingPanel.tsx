"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { movementConfig } from "@/lib/movement/config";

export default function YieldStreamingPanel() {
  return (
    <Card>
      <CardHeader className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div className="space-y-1">
          <CardTitle>Yield engine</CardTitle>
          <CardDescription>
            Movement testnet yields are simulated off-chain and synced to the app dashboard.
          </CardDescription>
        </div>
        <Badge variant="warning">Testnet</Badge>
      </CardHeader>
      <CardContent className="space-y-3 text-sm">
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Network</span>
          <span>Movement Testnet</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="text-muted-foreground">Chain ID</span>
          <span>{movementConfig.chainId}</span>
        </div>
        <p className="text-muted-foreground">
          Deposits are credited in MOVE, and activity is verified against on-chain transactions.
        </p>
      </CardContent>
    </Card>
  );
}

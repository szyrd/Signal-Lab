'use client';

import { ExternalLink, Activity, BarChart3, FileText, Bug } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const LINKS = [
  {
    label: 'Grafana Dashboard',
    description: 'Scenario metrics + Loki log panel',
    href: '/grafana/d/signal-lab-main/signal-lab-observability',
    icon: BarChart3,
    color: 'text-orange-500',
  },
  {
    label: 'Prometheus',
    description: 'Raw metrics & query explorer',
    href: 'http://localhost:9090',
    icon: Activity,
    color: 'text-red-500',
    external: true,
  },
  {
    label: 'Loki (Grafana Explore)',
    description: 'Filter logs by scenario_type label',
    href: '/grafana/explore?orgId=1&left=%7B%22datasource%22:%22loki%22,%22queries%22:%5B%7B%22refId%22:%22A%22,%22expr%22:%22%7Bapp%3D%5C%22signal-lab%5C%22%7D%20%7C%20json%22%7D%5D%7D',
    icon: FileText,
    color: 'text-blue-500',
  },
  {
    label: 'API Swagger Docs',
    description: 'NestJS OpenAPI — try scenarios directly',
    href: 'http://localhost:3001/api/docs',
    icon: Bug,
    color: 'text-emerald-500',
    external: true,
  },
];

export function ObsLinks() {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Activity className="h-5 w-5 text-primary" />
          Observability Links
        </CardTitle>
        <CardDescription>
          Click to verify signals across the stack — Grafana proxied via /grafana.
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-2">
        {LINKS.map((link) => {
          const Icon = link.icon;
          return (
            <a
              key={link.href}
              href={link.href}
              target={link.external ? '_blank' : undefined}
              rel={link.external ? 'noopener noreferrer' : undefined}
              className="flex items-center gap-3 rounded-md border px-3 py-2.5 text-sm hover:bg-muted/50 transition-colors group"
            >
              <Icon className={`h-4 w-4 shrink-0 ${link.color}`} />
              <div className="flex-1 min-w-0">
                <p className="font-medium leading-tight">{link.label}</p>
                <p className="text-xs text-muted-foreground truncate">{link.description}</p>
              </div>
              <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </a>
          );
        })}
      </CardContent>
    </Card>
  );
}

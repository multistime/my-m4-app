"use client";

import * as React from "react";
import {
  Activity,
  Cpu,
  Fan,
  HardDrive,
  MemoryStick,
  MonitorCog,
  RefreshCw,
} from "lucide-react";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  XAxis,
  YAxis,
} from "recharts";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { Separator } from "@/components/ui/separator";

const CPU_CHART_CONFIG = {
  cpu: {
    label: "Загрузка CPU",
    color: "var(--chart-1)",
  },
} satisfies ChartConfig;

const RAM_CHART_CONFIG = {
  used: {
    label: "Использовано, ГБ",
    color: "var(--chart-2)",
  },
  free: {
    label: "Свободно, ГБ",
    color: "var(--chart-4)",
  },
} satisfies ChartConfig;

const MAX_POINTS = 24;

function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n));
}

function nextSample(prev: {
  cpu: number;
  ramGb: number;
  temp: number;
}) {
  const cpu = clamp(
    prev.cpu + (Math.random() - 0.48) * 14,
    8,
    98
  );
  const ramGb = clamp(
    prev.ramGb + (Math.random() - 0.5) * 0.35,
    6.2,
    14.8
  );
  const temp = clamp(
    prev.temp + (Math.random() - 0.5) * 3,
    42,
    78
  );
  return { cpu, ramGb, temp };
}

/** Детерминированные точки: одинаковы на SSR и при гидратации (без Math.random). */
function buildInitialState(): {
  series: { t: string; cpu: number; ramGb: number }[];
  snapshot: {
    cpu: number;
    ramGb: number;
    ramTotal: number;
    diskUsed: number;
    diskTotal: number;
    temp: number;
  };
} {
  const initial: { t: string; cpu: number; ramGb: number }[] = [];
  let lastCpu = 40;
  let lastRamGb = 10;
  let lastTemp = 55;
  for (let i = 0; i < MAX_POINTS; i++) {
    const phase = (i / MAX_POINTS) * Math.PI * 2;
    const ripple = Math.cos((i / 6) * Math.PI);
    lastCpu = clamp(42 + Math.sin(phase) * 28 + ripple * 6, 8, 98);
    lastRamGb = clamp(9.2 + Math.sin(phase * 0.9) * 2.5, 6.2, 14.8);
    lastTemp = clamp(56 + Math.sin(phase * 1.1) * 12 + ripple * 3, 42, 78);
    initial.push({
      t: `${i}с`,
      cpu: Math.round(lastCpu * 10) / 10,
      ramGb: Math.round(lastRamGb * 100) / 100,
    });
  }
  return {
    series: initial,
    snapshot: {
      cpu: Math.round(lastCpu * 10) / 10,
      ramGb: Math.round(lastRamGb * 100) / 100,
      ramTotal: 16,
      diskUsed: 312,
      diskTotal: 512,
      temp: Math.round(lastTemp * 10) / 10,
    },
  };
}

export function SystemDashboard() {
  const initial = React.useMemo(() => buildInitialState(), []);
  const [series, setSeries] = React.useState(initial.series);
  const [snapshot, setSnapshot] = React.useState(initial.snapshot);
  const tempRef = React.useRef(initial.snapshot.temp);

  const tick = React.useCallback(() => {
    setSeries((prev) => {
      const last = prev[prev.length - 1];
      const s = nextSample({
        cpu: last?.cpu ?? 40,
        ramGb: last?.ramGb ?? 8,
        temp: tempRef.current,
      });
      tempRef.current = s.temp;
      setSnapshot((p) => ({
        ...p,
        cpu: Math.round(s.cpu * 10) / 10,
        ramGb: Math.round(s.ramGb * 100) / 100,
        temp: Math.round(s.temp * 10) / 10,
      }));
      return [
        ...prev.slice(-(MAX_POINTS - 1)),
        {
          t: new Date().toLocaleTimeString("ru-RU", {
            minute: "2-digit",
            second: "2-digit",
          }),
          cpu: Math.round(s.cpu * 10) / 10,
          ramGb: Math.round(s.ramGb * 100) / 100,
        },
      ];
    });
  }, []);

  React.useEffect(() => {
    const id = window.setInterval(tick, 2000);
    return () => window.clearInterval(id);
  }, [tick]);

  const ramBarData = React.useMemo(
    () => [
      {
        name: "ОЗУ",
        used: snapshot.ramGb,
        free: Math.max(0, snapshot.ramTotal - snapshot.ramGb),
      },
    ],
    [snapshot.ramGb, snapshot.ramTotal]
  );

  const diskPct = Math.round(
    (snapshot.diskUsed / snapshot.diskTotal) * 100
  );

  return (
    <div className="min-h-full bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 px-4 py-8 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <MonitorCog className="size-8 text-primary" aria-hidden />
              <h1 className="font-heading text-2xl font-semibold tracking-tight sm:text-3xl">
                Мониторинг ПК
              </h1>
              <Badge variant="secondary" className="font-normal">
                демо
              </Badge>
            </div>
            <p className="max-w-xl text-muted-foreground text-sm">
              Обзор нагрузки и ресурсов. Данные симулируются в браузере — для
              реальных метрик подключите локальный агент или API.
            </p>
          </div>
          <Button variant="outline" size="sm" onClick={tick} className="gap-2">
            <RefreshCw className="size-4" />
            Обновить
          </Button>
        </header>

        <Separator />

        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card size="sm">
            <CardHeader className="border-b pb-3">
              <CardDescription className="flex items-center gap-2">
                <Cpu className="size-4" />
                Процессор
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {snapshot.cpu}%
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
              <p className="text-muted-foreground text-xs">
                Средняя загрузка за окно графика
              </p>
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader className="border-b pb-3">
              <CardDescription className="flex items-center gap-2">
                <MemoryStick className="size-4" />
                Оперативная память
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {snapshot.ramGb} / {snapshot.ramTotal} ГБ
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
              <p className="text-muted-foreground text-xs">
                Использовано сейчас (симуляция)
              </p>
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader className="border-b pb-3">
              <CardDescription className="flex items-center gap-2">
                <Fan className="size-4" />
                Температура CPU
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {snapshot.temp}°C
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
              <p className="text-muted-foreground text-xs">
                Пакетный датчик (макет)
              </p>
            </CardContent>
          </Card>

          <Card size="sm">
            <CardHeader className="border-b pb-3">
              <CardDescription className="flex items-center gap-2">
                <HardDrive className="size-4" />
                Накопитель
              </CardDescription>
              <CardTitle className="text-2xl tabular-nums">
                {diskPct}%
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-3">
              <p className="text-muted-foreground text-xs">
                {snapshot.diskUsed} ГБ из {snapshot.diskTotal} ГБ
              </p>
            </CardContent>
          </Card>
        </section>

        <section className="grid gap-6 lg:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <Activity className="size-4 text-chart-1" />
                Загрузка CPU
              </CardTitle>
              <CardDescription>
                Процент за последние отсчёты (обновление каждые 2 с)
              </CardDescription>
            </CardHeader>
            <CardContent className="pl-0">
              <ChartContainer
                config={CPU_CHART_CONFIG}
                className="aspect-auto h-[280px] w-full"
              >
                <AreaChart
                  accessibilityLayer
                  data={series}
                  margin={{ left: 8, right: 8, top: 8, bottom: 0 }}
                >
                  <CartesianGrid vertical={false} strokeDasharray="3 3" />
                  <XAxis
                    dataKey="t"
                    tickLine={false}
                    axisLine={false}
                    tickMargin={8}
                    minTickGap={24}
                  />
                  <YAxis
                    width={40}
                    domain={[0, 100]}
                    tickLine={false}
                    axisLine={false}
                    tickFormatter={(v) => `${v}%`}
                  />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent indicator="line" />}
                  />
                  <defs>
                    <linearGradient id="fillCpu" x1="0" y1="0" x2="0" y2="1">
                      <stop
                        offset="5%"
                        stopColor="var(--color-cpu)"
                        stopOpacity={0.35}
                      />
                      <stop
                        offset="95%"
                        stopColor="var(--color-cpu)"
                        stopOpacity={0.02}
                      />
                    </linearGradient>
                  </defs>
                  <Area
                    dataKey="cpu"
                    type="monotone"
                    fill="url(#fillCpu)"
                    stroke="var(--color-cpu)"
                    strokeWidth={2}
                  />
                </AreaChart>
              </ChartContainer>
            </CardContent>
            <CardFooter className="text-muted-foreground text-xs">
              Area chart (recharts) + shadcn Chart
            </CardFooter>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-base">
                <MemoryStick className="size-4 text-chart-2" />
                ОЗУ: использовано / свободно
              </CardTitle>
              <CardDescription>
                Стек по объёму памяти (ГБ), мгновенный снимок
              </CardDescription>
            </CardHeader>
            <CardContent className="pl-0">
              <ChartContainer
                config={RAM_CHART_CONFIG}
                className="aspect-auto h-[280px] w-full"
              >
                <BarChart
                  accessibilityLayer
                  data={ramBarData}
                  layout="vertical"
                  margin={{ left: 8, right: 16, top: 8, bottom: 8 }}
                >
                  <CartesianGrid horizontal={false} strokeDasharray="3 3" />
                  <XAxis type="number" hide />
                  <YAxis
                    type="category"
                    dataKey="name"
                    width={48}
                    tickLine={false}
                    axisLine={false}
                  />
                  <ChartTooltip
                    cursor={false}
                    content={<ChartTooltipContent hideIndicator />}
                  />
                  <Bar
                    dataKey="used"
                    stackId="a"
                    fill="var(--color-used)"
                    radius={[0, 0, 0, 0]}
                    name="Использовано"
                  />
                  <Bar
                    dataKey="free"
                    stackId="a"
                    fill="var(--color-free)"
                    radius={[0, 4, 4, 0]}
                    name="Свободно"
                  />
                </BarChart>
              </ChartContainer>
            </CardContent>
            <CardFooter className="text-muted-foreground text-xs">
              Bar chart — сравнение занятой и свободной памяти
            </CardFooter>
          </Card>
        </section>
      </div>
    </div>
  );
}

import React, { useEffect, useRef } from 'react';
import {
  Chart,
  ChartConfiguration,
  ChartType,
  registerables,
} from 'chart.js';
import { useApp } from '../../context/AppContext';
import { THEME_COLORS } from '../../theme/tokens';
import { DataState } from '../../types/fleet';
import { StateView } from './StateView';

Chart.register(...registerables);

interface BackendChartProps {
  title: string;
  subtitle?: string;
  state: DataState;
  hasData: boolean;
  config: ChartConfiguration<ChartType> | null;
  emptyTitle?: string;
  emptyDescription?: string;
  errorMessage?: string | null;
  onRetry?: () => void;
  heightClass?: string;
}

export const BackendChart: React.FC<BackendChartProps> = ({
  title,
  subtitle,
  state,
  hasData,
  config,
  emptyTitle = 'No chart data available',
  emptyDescription = 'Chart analytics will render once backend records are returned.',
  errorMessage,
  onRetry,
  heightClass = 'h-64',
}) => {
  const { preferences } = useApp();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const chartInstanceRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (state !== 'success' || !hasData || !config || !canvasRef.current) {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
      return;
    }

    const canvas = canvasRef.current;
    const isDark = preferences.theme === 'dark';
    const textColor = isDark ? THEME_COLORS.dark.secondaryText : THEME_COLORS.light.secondaryText;
    const gridColor = isDark ? THEME_COLORS.dark.border : THEME_COLORS.light.border;

    try {
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
      }

      const themedConfig: ChartConfiguration<ChartType> = {
        ...config,
        options: {
          ...config.options,
          plugins: {
            ...config.options?.plugins,
            legend: {
              ...config.options?.plugins?.legend,
              labels: {
                color: textColor,
                font: { family: 'Inter, system-ui, sans-serif' },
              },
            },
          },
          scales: {
            x: {
              ticks: { color: textColor },
              grid: { color: gridColor },
            },
            y: {
              ticks: { color: textColor },
              grid: { color: gridColor },
            },
          },
        },
      };

      chartInstanceRef.current = new Chart(ctx, themedConfig);
    } catch {
      // Safe fallback in environments without canvas 2D support
    }

    return () => {
      if (chartInstanceRef.current) {
        chartInstanceRef.current.destroy();
        chartInstanceRef.current = null;
      }
    };
  }, [state, hasData, config, preferences.theme]);

  const effectiveState: DataState =
    state === 'success' && !hasData ? 'empty' : state;

  return (
    <section className="bg-[var(--bg-card)] border border-[var(--border-color)] rounded-lg p-5 flex flex-col gap-4">
      <div>
        <h3 className="text-lg font-semibold text-[var(--text-primary)]">{title}</h3>
        {subtitle && (
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">{subtitle}</p>
        )}
      </div>

      {effectiveState === 'success' && hasData ? (
        <div className={`relative w-full ${heightClass}`}>
          <canvas ref={canvasRef} aria-label={title} role="img" />
        </div>
      ) : (
        <StateView
          compact
          state={effectiveState}
          emptyTitle={emptyTitle}
          emptyDescription={emptyDescription}
          errorMessage={errorMessage}
          onRetry={onRetry}
        />
      )}
    </section>
  );
};

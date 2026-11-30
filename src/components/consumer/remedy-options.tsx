'use client';
import { useI18n } from "@/lib/i18n/provider";


// ============================================================
// KOI Recall Platform — Remedy Options v4.4
// Header-free — blade badge already labels this section
// ============================================================

import { Check, Wallet, Package, Wrench, Trash2, Ticket } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { Remedy } from '@/types';
import { RemedyType } from '@/types';
import { cn } from '@/lib/utils';
import { useState } from 'react';
import { isConsumerRemedyAvailable } from '@/lib/remedy-availability';

interface RemedyOptionsProps {
  remedies: Remedy[];
  onSelect?: (remedy: Remedy) => void;
  busyRemedyId?: string | null;
}

const ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  [RemedyType.REFUND]: Wallet,
  [RemedyType.REPLACEMENT]: Package,
  [RemedyType.REPAIR]: Wrench,
  [RemedyType.DISPOSAL_INSTRUCTION]: Trash2,
  [RemedyType.VOUCHER]: Ticket,
};

const ICON_STYLES: Record<string, { base: string; active: string; hover: string }> = {
  // Recall-related remedies use the brand red safety accent.
  [RemedyType.REPLACEMENT]: {
    base: 'border-brand/20 bg-brand-light text-brand',
    active: 'border-brand bg-brand text-white',
    hover: 'group-hover:border-brand/40 group-hover:text-brand',
  },
  // Green signals the positive financial outcome of a refund.
  [RemedyType.REFUND]: {
    base: 'border-success/20 bg-success/10 text-success',
    active: 'border-success bg-success text-white',
    hover: 'group-hover:border-success/40 group-hover:text-success',
  },
};

const DEFAULT_ICON_STYLE = {
  base: 'border-[#dcdfe6] bg-[#f5f7fa] text-[#606266]',
  active: 'border-[#409eff] bg-[#409eff] text-white',
  hover: 'group-hover:border-[#a0cfff] group-hover:text-[#409eff]',
};

export function RemedyOptions({ remedies, onSelect, busyRemedyId }: RemedyOptionsProps) {
  const { t } = useI18n();
  const [sel, setSel] = useState<string | null>(null);
  const availableRemedies = remedies.filter(isConsumerRemedyAvailable);
  const chosen = sel ? availableRemedies.find((r) => r.id === sel) : undefined;

  return (
    <div className="overflow-hidden rounded-md border border-[#dcdfe6] bg-white">
      {/* 头部：Available resolutions */}
      <div className="border-b border-[#ebeef5] bg-[#f5f7fa] px-4 py-3 sm:px-5">
        <p className="text-sm font-semibold text-[#303133]">{t("ui.available.resolutions.190aad")}</p>
        <p className="mt-1 text-xs leading-5 text-[#909399]">
          {t("ui.choose.one.option.to.start.your.claim.160de9")}</p>
      </div>

      {/* 内容区域：整体居中 */}
      <div className="flex flex-col items-center px-4 py-6 sm:px-5 sm:py-8">
        {/* 两个选项卡片：flex 居中 + 等宽 */}
        <div className="flex w-full max-w-2xl flex-col gap-3 sm:flex-row sm:gap-4">
          {availableRemedies.length === 0 && <p role="status" className="text-sm text-[#606266]">{t('remedy.unavailable')}</p>}
          {availableRemedies.map((r) => {
            const Icon = ICONS[r.type] || Package;
            const iconStyle = ICON_STYLES[r.type] || DEFAULT_ICON_STYLE;
            const active = sel === r.id;
            return (
              <button
                key={r.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSel(r.id)}
                className={cn(
                  'group relative flex-1 cursor-pointer rounded-md border p-5 text-center transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#409eff]/25',
                  active
                    ? 'border-[#409eff] bg-[#ecf5ff] ring-1 ring-[#409eff]/25'
                    : 'border-[#dcdfe6] bg-white hover:border-[#409eff]'
                )}
              >
                {/* ===== 关键改动：内容整体居中 ===== */}
                <div className="flex flex-col items-center gap-3">
                  {/* 图标：居中 */}
                  <div
                    className={cn(
                      'flex h-12 w-12 shrink-0 items-center justify-center rounded-full border transition-colors',
                      active ? iconStyle.active : `${iconStyle.base} ${iconStyle.hover}`
                    )}
                  >
                    <Icon className="h-5 w-5" />
                  </div>
                  {/* 文字区域：居中 */}
                  <div className="flex flex-col items-center">
                    <p className="text-sm font-semibold text-[#303133]">{r.title}</p>
                    <p className="mt-1 text-xs leading-5 text-[#606266]">{r.description}</p>
                    {r.compensationAmount && (
                      <p className="mt-2 text-sm font-semibold text-[#409eff]">
                        {t("ui.up.to.1a85c1")}{" "}{r.compensationAmount.toFixed(2)}
                      </p>
                    )}
                  </div>
                </div>
                {/* 选中对勾：保持右上角 */}
                <span
                  className={cn(
                    'absolute right-3 top-3 flex h-5 w-5 items-center justify-center rounded-full border',
                    active
                      ? 'border-[#409eff] bg-[#409eff] text-white'
                      : 'border-[#dcdfe6] bg-white'
                  )}
                >
                  {active && <Check className="h-3.5 w-3.5" strokeWidth={3} />}
                </span>
              </button>
            );
          })}
        </div>

        {/* 底部按钮 */}
        {sel && chosen && (
          <div className="mt-6 flex w-full max-w-2xl justify-center">
            <Button
              className="h-10 w-full px-5 text-sm font-medium sm:w-auto sm:min-w-[200px]"
              style={{
                backgroundColor:
                  busyRemedyId === chosen.id ? '#a0cfff' : '#409eff',
                borderColor: busyRemedyId === chosen.id ? '#a0cfff' : '#409eff',
                color: '#fff',
                opacity: 1,
              }}
              onClick={() => onSelect?.(chosen)}
              disabled={busyRemedyId === chosen.id}
            >
              {t(busyRemedyId === chosen.id
                ? "ui.preparing.draft.fcd3fe"
                : "ui.continue.with.selected.remedy.b8ad39")}
            </Button>
          </div>
        )}
      </div>
    </div>
  );
}

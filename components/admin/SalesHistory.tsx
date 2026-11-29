"use client";

import { useEffect, useState } from "react";
import { RotateCw } from "lucide-react";
import type { DailySales } from "../../types";
import { fetchDailySales, summarize } from "../../lib/sales";

const PERIODS = [7, 30] as const;
type Period = (typeof PERIODS)[number];

interface Result {
  key: string;
  records: DailySales[] | null;
  error: boolean;
}

const formatDay = (dateKey: string) => {
  const [, m, d] = dateKey.split('-');
  return `${Number(m)}/${Number(d)}`;
};

function BarChart({ records }: { records: DailySales[] }) {
  const max = Math.max(...records.map((r) => r.revenue), 1);
  const labelEvery = records.length > 10 ? 5 : 1;

  return (
    <div>
      <div className="h-52 flex items-end gap-1 border-b border-gray-200" role="img" aria-label="일별 매출 그래프">
        {records.map((r) => (
          <div key={r.date} className="flex-1 h-full flex flex-col justify-end items-center group relative">
            <span className="absolute -top-1 -translate-y-full hidden group-hover:block whitespace-nowrap text-xs font-bold bg-gray-800 text-white px-2 py-1 rounded-md z-10">
              {formatDay(r.date)} · {r.revenue.toLocaleString()}원 · {r.orderCount}건
            </span>
            <div
              className={`w-full max-w-10 rounded-t-md ${r.revenue > 0 ? 'bg-brand group-hover:bg-accent' : 'bg-gray-100'}`}
              style={{ height: `${Math.max((r.revenue / max) * 100, r.revenue > 0 ? 3 : 1)}%` }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-1 mt-2">
        {records.map((r, i) => (
          <span key={r.date} className="flex-1 text-center text-xs font-bold text-gray-400">
            {i % labelEvery === 0 || i === records.length - 1 ? formatDay(r.date) : ''}
          </span>
        ))}
      </div>
    </div>
  );
}

/** 영업 마감 때 저장된 daily_sales 기록을 기간별로 보여준다 */
export default function SalesHistory() {
  const [period, setPeriod] = useState<Period>(7);
  const [reloadCount, setReloadCount] = useState(0);
  const [result, setResult] = useState<Result | null>(null);
  const requestKey = `${period}-${reloadCount}`;

  useEffect(() => {
    let ignore = false;
    fetchDailySales(period)
      .then((records) => { if (!ignore) setResult({ key: requestKey, records, error: false }); })
      .catch((error) => {
        console.error(error);
        if (!ignore) setResult({ key: requestKey, records: null, error: true });
      });
    return () => { ignore = true; };
  }, [period, requestKey]);

  const isLoading = result?.key !== requestKey;
  const records = !isLoading ? result?.records : null;
  const summary = records ? summarize(records) : null;

  return (
    <section className="bg-white p-8 rounded-2xl shadow-sm border border-gray-200">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-6">
        <div>
          <h3 className="text-2xl font-bold text-gray-800">매출 기록</h3>
          <p className="text-sm text-gray-500 mt-1">영업 마감 때 저장된 매출입니다. 오늘 매출은 마감 후 반영됩니다.</p>
        </div>
        <div className="flex items-center gap-2">
          {PERIODS.map((p) => (
            <button
              key={p}
              onClick={() => setPeriod(p)}
              className={`px-4 py-2 rounded-lg font-bold text-sm ${period === p ? 'bg-brand text-white' : 'bg-gray-100 text-gray-500 hover:bg-gray-200'}`}
            >
              최근 {p}일
            </button>
          ))}
          <button onClick={() => setReloadCount((c) => c + 1)} aria-label="새로고침" className="p-2 rounded-lg bg-gray-100 text-gray-500 hover:bg-gray-200">
            <RotateCw size={18} />
          </button>
        </div>
      </div>

      {isLoading && <div className="h-72 rounded-xl bg-gray-50 animate-pulse" />}

      {!isLoading && result?.error && (
        <p className="py-16 text-center text-gray-400 font-bold">매출 기록을 불러오지 못했습니다.</p>
      )}

      {records && summary && (
        <div className="flex flex-col gap-8">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { label: '기간 매출', value: `${summary.revenue.toLocaleString()}원` },
              { label: '주문 수', value: `${summary.orderCount.toLocaleString()}건` },
              { label: '영업일 평균 매출', value: `${summary.averageRevenue.toLocaleString()}원` },
            ].map((item) => (
              <div key={item.label} className="bg-gray-50 rounded-xl p-4">
                <p className="text-sm font-bold text-gray-500">{item.label}</p>
                <p className="text-2xl font-black text-gray-800 mt-1">{item.value}</p>
              </div>
            ))}
          </div>

          <BarChart records={records} />

          <div>
            <h4 className="text-lg font-bold text-gray-800 mb-3">기간 인기 메뉴</h4>
            {summary.topItems.length === 0 ? (
              <p className="text-gray-400 font-medium">기간 내 매출 기록이 없습니다.</p>
            ) : (
              <ol className="flex flex-col gap-2">
                {summary.topItems.map(([name, count], index) => (
                  <li key={name} className="flex items-center gap-3 bg-gray-50 px-4 py-3 rounded-xl">
                    <span className="w-7 text-center font-black text-brand">{index + 1}</span>
                    <span className="flex-1 font-bold text-gray-800">{name}</span>
                    <span className="font-black text-brand">{count}개</span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

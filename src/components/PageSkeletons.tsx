export function DashboardSkeleton() {
  return (
    <div className="space-y-6 animate-pulse">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-64 rounded-xl bg-slate-200" />
          <div className="h-4 w-80 max-w-full rounded-lg bg-slate-200/80" />
        </div>
        <div className="flex gap-2.5">
          <div className="h-10 w-44 rounded-xl bg-slate-200" />
          <div className="h-10 w-44 rounded-xl bg-indigo-200" />
        </div>
      </div>

      {/* 4 KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="h-32 rounded-2xl bg-indigo-200/70 p-5" />
        <div className="h-32 rounded-2xl bg-emerald-200/70 p-5" />
        <div className="h-32 rounded-2xl bg-white border border-slate-200/80 p-5 space-y-3">
          <div className="flex justify-between">
            <div className="h-3 w-28 rounded bg-slate-200" />
            <div className="h-8 w-8 rounded-xl bg-slate-200" />
          </div>
          <div className="h-7 w-32 rounded-lg bg-slate-200" />
          <div className="h-3 w-36 rounded bg-slate-100" />
        </div>
        <div className="h-32 rounded-2xl bg-white border border-slate-200/80 p-5 space-y-3">
          <div className="flex justify-between">
            <div className="h-3 w-28 rounded bg-slate-200" />
            <div className="h-8 w-8 rounded-xl bg-slate-200" />
          </div>
          <div className="h-7 w-16 rounded-lg bg-slate-200" />
          <div className="h-3 w-36 rounded bg-slate-100" />
        </div>
      </div>

      {/* Chart + Right Panel */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 h-56 flex flex-col justify-between">
            <div className="flex items-center gap-3">
              <div className="h-6 w-6 rounded-lg bg-slate-200" />
              <div className="h-5 w-56 rounded-lg bg-slate-200" />
            </div>
            <div className="grid grid-cols-7 gap-3 items-end h-28">
              {[50, 80, 35, 95, 60, 75, 40].map((h, i) => (
                <div
                  key={i}
                  style={{ height: `${h}%` }}
                  className="rounded-t-lg bg-slate-200"
                />
              ))}
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4">
            <div className="h-5 w-56 rounded-lg bg-slate-200" />
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex items-center justify-between py-2">
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-48 rounded bg-slate-200" />
                  <div className="h-3 w-64 rounded bg-slate-100" />
                </div>
                <div className="h-6 w-24 rounded-full bg-slate-200" />
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/80 p-5 space-y-4 h-72">
          <div className="h-5 w-40 rounded-lg bg-slate-200" />
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center justify-between py-2">
              <div className="space-y-1.5">
                <div className="h-4 w-32 rounded bg-slate-200" />
                <div className="h-3 w-24 rounded bg-slate-100" />
              </div>
              <div className="h-8 w-20 rounded-xl bg-slate-200" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function TablePageSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-7 w-56 rounded-xl bg-slate-200" />
          <div className="h-4 w-80 max-w-full rounded-lg bg-slate-200/80" />
        </div>
        <div className="h-10 w-44 rounded-xl bg-indigo-200" />
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="h-10 flex-1 rounded-xl bg-white border border-slate-200" />
        <div className="h-10 w-44 rounded-xl bg-white border border-slate-200" />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden">
        <div className="h-11 bg-slate-50 border-b border-slate-200/80 px-4 flex items-center gap-4">
          <div className="h-3 w-24 rounded bg-slate-200" />
          <div className="h-3 w-32 rounded bg-slate-200" />
          <div className="h-3 w-24 rounded bg-slate-200 ml-auto" />
        </div>
        <div className="divide-y divide-slate-100">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="px-4 py-4 flex items-center justify-between gap-4">
              <div className="flex items-center gap-3 flex-1">
                <div className="h-9 w-9 rounded-xl bg-slate-200 shrink-0" />
                <div className="space-y-2 flex-1">
                  <div className="h-4 w-48 rounded bg-slate-200" />
                  <div className="h-3 w-32 rounded bg-slate-100" />
                </div>
              </div>
              <div className="h-6 w-20 rounded-full bg-slate-200" />
              <div className="h-8 w-20 rounded-lg bg-slate-100" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export function RoutesPageSkeleton() {
  return (
    <div className="space-y-5 animate-pulse">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="space-y-2">
          <div className="h-7 w-64 rounded-xl bg-slate-200" />
          <div className="h-4 w-80 max-w-full rounded-lg bg-slate-200/80" />
        </div>
        <div className="h-10 w-44 rounded-xl bg-slate-200" />
      </div>

      <div className="h-16 bg-white rounded-2xl border border-slate-200/80 p-4 flex items-center gap-3">
        <div className="h-9 w-40 rounded-xl bg-slate-200" />
        <div className="h-9 w-36 rounded-xl bg-slate-200" />
        <div className="h-9 w-48 rounded-xl bg-slate-100" />
      </div>

      {[1, 2].map((card) => (
        <div
          key={card}
          className="bg-white rounded-2xl border border-slate-200/80 overflow-hidden"
        >
          <div className="h-14 bg-slate-200/70 px-5 flex items-center justify-between">
            <div className="h-5 w-44 rounded-lg bg-slate-300" />
            <div className="h-8 w-36 rounded-xl bg-slate-300" />
          </div>
          <div className="divide-y divide-slate-100">
            {[1, 2].map((row) => (
              <div key={row} className="p-5 flex flex-col lg:flex-row justify-between gap-4">
                <div className="space-y-2.5 flex-1">
                  <div className="flex gap-2">
                    <div className="h-6 w-20 rounded-lg bg-slate-200" />
                    <div className="h-6 w-16 rounded-lg bg-slate-200" />
                    <div className="h-6 w-24 rounded-full bg-slate-200" />
                  </div>
                  <div className="h-4 w-52 rounded bg-slate-200" />
                  <div className="h-4 w-72 max-w-full rounded bg-slate-100" />
                </div>
                <div className="w-full lg:w-72 h-24 rounded-xl bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export function FormPageSkeleton() {
  return (
    <div className="space-y-6 max-w-4xl animate-pulse">
      <div className="flex items-center gap-3">
        <div className="h-9 w-9 rounded-xl bg-slate-200" />
        <div className="space-y-2">
          <div className="h-7 w-64 rounded-xl bg-slate-200" />
          <div className="h-4 w-80 max-w-full rounded-lg bg-slate-200/80" />
        </div>
      </div>

      {[1, 2, 3].map((block) => (
        <div
          key={block}
          className="bg-white rounded-2xl border border-slate-200/80 p-6 space-y-4"
        >
          <div className="h-5 w-52 rounded-lg bg-slate-200" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="h-10 rounded-xl bg-slate-100" />
            <div className="h-10 rounded-xl bg-slate-100" />
          </div>
          <div className="h-10 rounded-xl bg-slate-100" />
        </div>
      ))}
    </div>
  );
}

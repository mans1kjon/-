import React from 'react';
import { motion } from 'motion/react';
import { Clock, Car, Activity, ChevronRight, Search } from 'lucide-react';

interface Props {
  history: any[];
}

export const HistoryView: React.FC<Props> = ({ history }) => {
  const [filter, setFilter] = React.useState('');

  const filteredHistory = history.filter(h => 
    `${h.brand} ${h.model}`.toLowerCase().includes(filter.toLowerCase()) ||
    h.symptoms.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <h2 className="text-2xl font-bold text-white flex items-center gap-3">
          <Clock className="text-sky-500" /> История диагностик
        </h2>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" size={16} />
          <input
            type="text"
            placeholder="Поиск по марке или симптому..."
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="bg-slate-900 border border-slate-800 rounded-lg pl-10 pr-4 py-2 text-sm text-white outline-none focus:border-sky-500 w-full md:w-64"
          />
        </div>
      </div>

      {filteredHistory.length === 0 ? (
        <div className="text-center py-20 bg-slate-900/30 rounded-2xl border border-dashed border-slate-800">
          <p className="text-slate-500">История пуста или ничего не найдено</p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredHistory.map((item, idx) => (
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: idx * 0.05 }}
              key={item.id}
              className="glass-card p-4 rounded-xl hover:border-sky-500/50 transition-colors group cursor-pointer"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex gap-4">
                  <div className="w-12 h-12 bg-slate-800 rounded-lg flex items-center justify-center shrink-0">
                    <Car className="text-sky-400" size={24} />
                  </div>
                  <div>
                    <h3 className="font-bold text-white uppercase tracking-tight">
                      {item.brand} {item.model} {item.year}
                    </h3>
                    <div className="flex items-center gap-3 mt-1">
                      <span className="text-[10px] font-mono text-slate-500 uppercase">
                        {new Date(item.timestamp).toLocaleString()}
                      </span>
                      <span className="text-[10px] font-mono text-sky-500 uppercase">
                        {item.system}
                      </span>
                    </div>
                    <p className="text-xs text-slate-400 mt-2 line-clamp-1 italic">
                      Симптомы: {item.symptoms}
                    </p>
                  </div>
                </div>
                <ChevronRight className="text-slate-700 group-hover:text-sky-500 transition-colors" />
              </div>
              
              <div className="mt-4 flex flex-wrap gap-2">
                {item.causes?.slice(0, 3).map((cause: any, cIdx: number) => (
                  <span key={cIdx} className="px-2 py-1 bg-slate-950 border border-slate-800 rounded text-[9px] text-slate-500 uppercase">
                    {cause.title}
                  </span>
                ))}
                {(item.causes?.length || 0) > 3 && (
                  <span className="px-2 py-1 text-[9px] text-slate-600 uppercase">
                    +{(item.causes?.length || 0) - 3} еще
                  </span>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

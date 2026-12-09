import React from 'react';
import { motion } from 'motion/react';
import { Plus, Trash2 } from 'lucide-react';
import {
  AnimatedKhmerCounter,
  EditableText,
  GoldCornerBrackets,
  SPRING_CONFIG,
} from '../SlideMotifs';
import type { SlideLayoutProps } from './types';

/**
 * Layout 09 — Structured Comparison Table / Animated KPI Data Showcase
 * Strictly enforces >= 22px cell/body typography and max 4-5 table rows per slide.
 */
export const Layout09TableKpi: React.FC<SlideLayoutProps> = ({
  slide,
  editable,
  fontScale,
  intensity,
  revealStep,
  onUpdateSlide,
}) => {
  const isKpi = slide.variant === 'kpi' || (!slide.tableData && Boolean(slide.kpiStats?.length));

  if (isKpi) {
    const stats = (slide.kpiStats ?? []).slice(0, 4);

    const updateKpi = (idx: number, patch: Partial<(typeof stats)[number]>) => {
      onUpdateSlide?.((prev) => ({
        ...prev,
        kpiStats: (prev.kpiStats ?? []).map((k, i) => (i === idx ? { ...k, ...patch } : k)),
      }));
    };

    return (
      <div className="w-full h-full flex flex-col justify-between gap-8 pt-2">
        <div
          className={`flex-1 grid gap-8 items-stretch ${
            stats.length <= 3 ? 'grid-cols-3' : 'grid-cols-4'
          }`}
        >
          {stats.map((stat, idx) => {
            const isVisible = idx < revealStep;
            const isNavy = idx === 0;

            return (
              <motion.div
                key={stat.id}
                initial={intensity === 'off' ? false : { opacity: 0, y: 30 }}
                animate={{ opacity: isVisible ? 1 : 0.08, y: isVisible ? 0 : 18 }}
                transition={{
                  ...SPRING_CONFIG[intensity],
                  delay: intensity === 'off' ? 0 : idx * 0.11,
                }}
                className={`relative p-9 border-2 shadow-md flex flex-col justify-between ${
                  isNavy
                    ? 'bg-[#161B45] border-[#B6975B] text-[#F4F1EA]'
                    : idx === 1
                      ? 'bg-[#ECE4D2] border-[#B6975B] text-[#161B45]'
                      : 'bg-[#FFFFFF] border-[#D7CEBC] text-[#161B45]'
                }`}
              >
                <GoldCornerBrackets
                  color={isNavy ? '#B6975B' : '#8A6D3B'}
                  inset={11}
                  size={16}
                />

                <div>
                  <div
                    className={`kh-heading font-extrabold mb-4 ${
                      isNavy ? 'text-[#F4E6C3]' : 'text-[#161B45]'
                    }`}
                    style={{ fontSize: `${Math.round(74 * fontScale)}px`, lineHeight: 1.15 }}
                  >
                    {editable ? (
                      <EditableText
                        value={stat.value}
                        onChange={(val) => updateKpi(idx, { value: val })}
                        editable={editable}
                      />
                    ) : (
                      <AnimatedKhmerCounter
                        value={stat.value}
                        numericValue={stat.numericValue}
                        suffix={stat.suffix}
                        intensity={intensity}
                      />
                    )}
                  </div>

                  <EditableText
                    as="h3"
                    value={stat.label}
                    onChange={(val) => updateKpi(idx, { label: val })}
                    editable={editable}
                    multiline
                    className={`kh-heading font-bold mb-3 ${
                      isNavy ? 'text-[#FFFFFF]' : 'text-[#161B45]'
                    }`}
                    style={{ fontSize: `${Math.round(28 * fontScale)}px` }}
                  />

                  {stat.sublabel && (
                    <EditableText
                      as="p"
                      value={stat.sublabel}
                      onChange={(val) => updateKpi(idx, { sublabel: val })}
                      editable={editable}
                      multiline
                      className={`kh-body ${isNavy ? 'text-[#ECE4D2]' : 'text-[#333754]'}`}
                      style={{ fontSize: `${Math.round(23 * fontScale)}px`, lineHeight: 1.7 }}
                    />
                  )}
                </div>

                {/* Progress Indicator Bar */}
                {stat.progress !== undefined && (
                  <div className="pt-6">
                    <div
                      className={`w-full h-3.5 overflow-hidden ${
                        isNavy ? 'bg-[#FFFFFF]/15' : 'bg-[#161B45]/12'
                      }`}
                    >
                      <motion.div
                        className="h-full bg-[#B6975B]"
                        initial={intensity === 'off' ? { width: `${stat.progress}%` } : { width: 0 }}
                        animate={{ width: `${stat.progress}%` }}
                        transition={{ duration: 0.85, delay: idx * 0.12 + 0.15 }}
                      />
                    </div>
                  </div>
                )}
              </motion.div>
            );
          })}
        </div>

        {slide.corePrinciple && (
          <div className="bg-[#161B45] border-2 border-[#B6975B] px-10 py-5">
            <EditableText
              value={slide.corePrinciple}
              onChange={(val) => onUpdateSlide?.((p) => ({ ...p, corePrinciple: val }))}
              editable={editable}
              className="kh-heading font-bold text-[#F4E6C3] text-center"
              style={{ fontSize: `${Math.round(25 * fontScale)}px` }}
            />
          </div>
        )}
      </div>
    );
  }

  // --- STRUCTURED COMPARISON TABLE VARIANT ---
  const tableData = slide.tableData ?? {
    headers: ['លក្ខណៈវិនិច្ឆ័យ', 'Generative AI', 'Agentic AI'],
    rows: [
      ['មុខងារស្នូល', 'បង្កើតខ្លឹមសារតាមសំណួរ', 'រៀបចំផែនការ និងប្រតិបត្តិការងារ'],
      ['ការប្រើឧបករណ៍', 'ប្រើតែម៉ូដែលភាសា', 'តភ្ជាប់ Search, Apps & Connectors'],
      ['កម្រិតស្វ័យភាព', 'មនុស្សដឹកនាំគ្រប់ជំហាន', 'ដំណើរការច្រើនជំហានដោយស្វ័យប្រវត្តិ'],
    ],
  };

  const updateHeader = (colIdx: number, val: string) => {
    onUpdateSlide?.((p) => {
      const td = p.tableData ?? tableData;
      return {
        ...p,
        tableData: {
          ...td,
          headers: td.headers.map((h, i) => (i === colIdx ? val : h)),
        },
      };
    });
  };

  const updateCell = (rowIdx: number, colIdx: number, val: string) => {
    onUpdateSlide?.((p) => {
      const td = p.tableData ?? tableData;
      return {
        ...p,
        tableData: {
          ...td,
          rows: td.rows.map((r, ri) =>
            ri === rowIdx ? r.map((c, ci) => (ci === colIdx ? val : c)) : r
          ),
        },
      };
    });
  };

  const addRow = () => {
    if (tableData.rows.length >= 5) return;
    onUpdateSlide?.((p) => {
      const td = p.tableData ?? tableData;
      return {
        ...p,
        tableData: {
          ...td,
          rows: [...td.rows, td.headers.map(() => 'ខ្លឹមសារថ្មី')],
        },
      };
    });
  };

  const removeRow = (rowIdx: number) => {
    if (tableData.rows.length <= 1) return;
    onUpdateSlide?.((p) => {
      const td = p.tableData ?? tableData;
      return {
        ...p,
        tableData: {
          ...td,
          rows: td.rows.filter((_, ri) => ri !== rowIdx),
        },
      };
    });
  };

  return (
    <div className="w-full h-full flex flex-col justify-center gap-6">
      <div className="relative bg-[#FFFFFF] border-2 border-[#B6975B] shadow-lg overflow-hidden">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-[#161B45] text-[#F4E6C3]">
              {tableData.headers.map((header, colIdx) => (
                <th
                  key={colIdx}
                  className="text-left px-8 py-6 border-r border-[#B6975B]/35 last:border-r-0 kh-heading font-bold"
                  style={{ fontSize: `${Math.round(27 * fontScale)}px` }}
                >
                  <EditableText
                    value={header}
                    onChange={(val) => updateHeader(colIdx, val)}
                    editable={editable}
                  />
                </th>
              ))}
              {editable && <th className="w-16 bg-[#161B45]" />}
            </tr>
          </thead>
          <tbody>
            {tableData.rows.slice(0, 5).map((row, rowIdx) => {
              const isVisible = rowIdx < revealStep;
              return (
                <motion.tr
                  key={rowIdx}
                  initial={intensity === 'off' ? false : { opacity: 0, x: -16 }}
                  animate={{ opacity: isVisible ? 1 : 0.1, x: 0 }}
                  transition={{ ...SPRING_CONFIG[intensity], delay: rowIdx * 0.08 }}
                  className={rowIdx % 2 === 0 ? 'bg-[#FFFFFF]' : 'bg-[#F9F7F2]'}
                >
                  {row.map((cell, colIdx) => (
                    <td
                      key={colIdx}
                      className={`px-8 py-5 border-t border-r border-[#D8CEBC] last:border-r-0 ${
                        colIdx === 0
                          ? 'kh-heading font-bold text-[#161B45] bg-[#ECE4D2]/55'
                          : 'kh-body text-[#333754]'
                      }`}
                      style={{ fontSize: `${Math.round(24 * fontScale)}px`, lineHeight: 1.72 }}
                    >
                      <EditableText
                        value={cell}
                        onChange={(val) => updateCell(rowIdx, colIdx, val)}
                        editable={editable}
                        multiline
                      />
                    </td>
                  ))}
                  {editable && (
                    <td className="border-t border-[#D8CEBC] text-center px-2">
                      <button
                        type="button"
                        aria-label="លុបជួរតារាង"
                        onClick={() => removeRow(rowIdx)}
                        className="p-2 text-[#8A6D3B] hover:text-red-700 cursor-pointer"
                      >
                        <Trash2 className="w-5 h-5" />
                      </button>
                    </td>
                  )}
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>

      {editable && tableData.rows.length < 5 && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={addRow}
            className="flex items-center gap-2 px-5 py-2.5 bg-[#ECE4D2] border border-[#B6975B] text-[#161B45] kh-heading font-bold text-[20px] hover:bg-[#e3d7be] cursor-pointer"
          >
            <Plus className="w-5 h-5" />
            បន្ថែមជួរតារាង (អតិបរមា ៥ ជួរ)
          </button>
        </div>
      )}
    </div>
  );
};

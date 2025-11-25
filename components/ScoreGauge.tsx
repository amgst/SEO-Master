import React from 'react';
import { RadialBarChart, RadialBar, PolarAngleAxis, ResponsiveContainer } from 'recharts';

interface ScoreGaugeProps {
  score: number;
  size?: number;
  label?: string;
}

const ScoreGauge: React.FC<ScoreGaugeProps> = ({ score, size = 200, label = "SEO Score" }) => {
  const data = [{ name: 'score', value: score }];
  
  const getColor = (s: number) => {
    if (s >= 90) return '#16a34a'; // green-600
    if (s >= 50) return '#ea580c'; // orange-600
    return '#dc2626'; // red-600
  };

  const color = getColor(score);

  return (
    <div className="relative flex flex-col items-center justify-center" style={{ width: size, height: size }}>
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart 
          innerRadius="70%" 
          outerRadius="100%" 
          barSize={10} 
          data={data} 
          startAngle={90} 
          endAngle={-270}
        >
          <PolarAngleAxis type="number" domain={[0, 100]} angleAxisId={0} tick={false} />
          <RadialBar
            background={{ fill: '#f1f5f9' }}
            clockWise
            dataKey="value"
            cornerRadius={100}
            fill={color}
          />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-4xl font-bold" style={{ color }}>{score}</span>
        <span className="text-sm text-slate-500 font-medium uppercase tracking-wide mt-1">{label}</span>
      </div>
    </div>
  );
};

export default ScoreGauge;
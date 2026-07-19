import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { format } from 'date-fns';
import { th } from 'date-fns/locale';

interface Props {
  data: any[];
  thresholdMin: number;
  thresholdMax: number;
  color?: string;
  dataKey?: string;
  unit?: string;
}

export default function LiveChart({ data, thresholdMin, thresholdMax, color = '#06b6d4', dataKey = 'temperature', unit = '°C' }: Props) {
  return (
    <div style={{ width: '100%', height: '300px' }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.1)" vertical={false} />
          <XAxis 
            dataKey="timestamp" 
            tickFormatter={(tick) => format(new Date(tick), 'HH:mm')}
            stroke="rgba(255,255,255,0.5)"
            fontSize={12}
            tickLine={false}
          />
          <YAxis 
            stroke="rgba(255,255,255,0.5)"
            fontSize={12}
            tickLine={false}
            domain={['dataMin - 5', 'dataMax + 5']}
          />
          <Tooltip 
            contentStyle={{ backgroundColor: 'var(--card-bg)', border: '1px solid var(--border-color)', borderRadius: '8px' }}
            labelFormatter={(label) => format(new Date(label), 'dd MMM yyyy HH:mm:ss', { locale: th })}
            formatter={(value: number) => [`${value.toFixed(1)} ${unit}`, dataKey]}
          />
          <ReferenceLine y={thresholdMax} stroke="var(--critical-color)" strokeDasharray="3 3" />
          <ReferenceLine y={thresholdMin} stroke="var(--critical-color)" strokeDasharray="3 3" />
          <Line 
            type="monotone" 
            dataKey={dataKey} 
            stroke={color} 
            strokeWidth={3}
            dot={false}
            activeDot={{ r: 6, fill: color, stroke: '#fff', strokeWidth: 2 }}
            isAnimationActive={true}
            animationDuration={500}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

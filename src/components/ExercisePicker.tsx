import { EXERCISES, exerciseById } from '../lib/exercises';
import { MUSCLES, MUSCLE_LABEL } from '../lib/format';
import { alternativesFor } from '../lib/guides';

/**
 * 종목 고르기(근육별 묶음). replacing 을 주면 맨 위에 같은 부위·비슷한 동작의 추천 대체 종목을 먼저 보여 준다.
 * 고르면 바로 onPick 을 부르고 선택은 다시 비운다.
 */
export function ExercisePicker({
  label,
  placeholder,
  onPick,
  homeOnly,
  exclude = [],
  replacing,
}: {
  label: string;
  placeholder: string;
  onPick: (id: string) => void;
  homeOnly: boolean;
  exclude?: string[];
  replacing?: string;
}) {
  const options = EXERCISES.filter((x) => (!homeOnly || x.home) && !exclude.includes(x.id) && x.id !== replacing);
  const alts = replacing ? alternativesFor(replacing, homeOnly, 4).filter((x) => !exclude.includes(x.id)) : [];
  const sameMuscle = replacing ? exerciseById(replacing)?.primary : undefined;
  return (
    <select
      className="select"
      value=""
      aria-label={label}
      onChange={(e) => {
        if (e.target.value) onPick(e.target.value);
      }}
    >
      <option value="">{placeholder}</option>
      {alts.length > 0 && (
        <optgroup label="추천 대체 종목">
          {alts.map((x) => (
            <option key={`alt-${x.id}`} value={x.id}>
              {x.name}
            </option>
          ))}
        </optgroup>
      )}
      {[...MUSCLES].sort((a, b) => Number(b === sameMuscle) - Number(a === sameMuscle)).map((m) => {
        const list = options.filter((x) => x.primary === m);
        if (!list.length) return null;
        return (
          <optgroup key={m} label={MUSCLE_LABEL[m]}>
            {list.map((x) => (
              <option key={x.id} value={x.id}>
                {x.name}
              </option>
            ))}
          </optgroup>
        );
      })}
    </select>
  );
}

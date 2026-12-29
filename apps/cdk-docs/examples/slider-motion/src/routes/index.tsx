import { signal } from "@rivetjs/reactivity";
import { Label } from "@rivetjs/cdk/label";
import { Slider, SliderFill, sliderMotion, SliderOutput, SliderThumb, SliderTrack } from "@rivetjs/cdk/slider";

export const head = { title: "Slider motion" };

// #region demo
const MOTION = sliderMotion({ bubbleClass: "bubble" });

export default function MovingSlider() {
  const volume = signal(30);
  return (
    <div class="demo">
      <Slider id="volume" value={volume} motion={MOTION}>
        <Label>Volume</Label>
        <SliderOutput />
        <SliderTrack>
          <SliderFill />
          <SliderThumb />
        </SliderTrack>
      </Slider>
      <button id="full" type="button" onClick={() => volume.set(100)}>
        Full
      </button>
    </div>
  );
}
// #endregion

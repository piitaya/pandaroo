import {
  useEffect,
  useRef,
  useState,
  type ComponentProps,
  type RefObject,
} from "react";
import classes from "./FadedScroller.module.css";

const EDGE = 16;

export function FadedScroller({
  className = "",
  children,
  scrollerRef,
  ...props
}: Omit<ComponentProps<"div">, "ref"> & {
  scrollerRef?: RefObject<HTMLDivElement | null>;
}) {
  const ownRef = useRef<HTMLDivElement>(null);
  const ref = scrollerRef ?? ownRef;
  const [hasMoreLeft, setMoreLeft] = useState(false);
  const [hasMoreRight, setMoreRight] = useState(false);

  const update = () => {
    const el = ref.current;
    if (!el) return;
    setMoreLeft(el.scrollLeft > EDGE);
    setMoreRight(el.scrollLeft + el.clientWidth < el.scrollWidth - EDGE);
  };

  useEffect(update);

  useEffect(() => {
    window.addEventListener("resize", update);
    return () => window.removeEventListener("resize", update);
  });

  return (
    <div
      {...props}
      ref={ref}
      className={`${classes.scroller} ${className}`}
      data-more-left={hasMoreLeft || undefined}
      data-more-right={hasMoreRight || undefined}
      onScroll={update}
    >
      {children}
    </div>
  );
}

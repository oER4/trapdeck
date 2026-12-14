import { ActionIcon, Affix, Transition } from "@mantine/core";
import { useWindowScroll } from "@mantine/hooks";
import ChevronUpIcon from "~icons/akar-icons/circle-chevron-up";

export function ScrollToTop() {
  const [scroll, scrollTo] = useWindowScroll();
  return (
    <Affix position={{ bottom: 32, right: 32 }}>
      <Transition transition="slide-up" mounted={scroll.y >= 400}>
        {(styles) => (
          <ActionIcon
            style={styles}
            size="xl"
            radius="xl"
            variant="default"
            onClick={() => scrollTo({ y: 0 })}
          >
            <ChevronUpIcon className="size-8" />
          </ActionIcon>
        )}
      </Transition>
    </Affix>
  );
}

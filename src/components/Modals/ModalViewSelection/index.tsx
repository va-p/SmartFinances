import React, { ReactNode } from 'react';
import { Overlay, Title, Container } from './styles';

import {
  BottomSheetProps,
  BottomSheetModal,
  BottomSheetView,
  BottomSheetScrollView,
} from '@gorhom/bottom-sheet';
import { useTheme } from 'styled-components';

import { Gradient } from '@components/Gradient';

import { ThemeProps } from '@interfaces/theme';

type Props = BottomSheetProps & {
  title: string;
  bottomSheetRef?: any;
  children: ReactNode;
};

function OverlayComponent() {
  return <Overlay />;
}

function GradientComponent({ roundCorners }: { roundCorners: boolean }) {
  return <Gradient roundCorners={roundCorners} />;
}

export function ModalViewSelection({
  title,
  bottomSheetRef = undefined,
  children,
  ...rest
}: Props) {
  const theme = useTheme() as ThemeProps;

  return (
    <BottomSheetModal
      ref={bottomSheetRef}
      stackBehavior='push'
      enablePanDownToClose
      enableContentPanningGesture={false}
      backdropComponent={() => OverlayComponent()}
      backgroundStyle={{ backgroundColor: theme.colors.background }}
      backgroundComponent={() => GradientComponent({roundCorners: true})}
      handleIndicatorStyle={{ backgroundColor: theme.colors.primary }}
      {...rest}
    >
      <BottomSheetScrollView showsVerticalScrollIndicator={false}>
        <Title>{title}</Title>

        <Container>{children}</Container>
      </BottomSheetScrollView>
    </BottomSheetModal>
  );
}

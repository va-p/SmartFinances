import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent } from 'react-native';
import {
  Button,
  ButtonsContainer,
  Container,
  AnimatedButton,
  Icon,
  Title,
  TransactionTypeProps,
} from './styles';

import {
  withTiming,
  useSharedValue,
  useAnimatedStyle,
} from 'react-native-reanimated';
import {  scheduleOnRN } from 'react-native-worklets';

type TabButtonType = {
  title: string;
};

type Props = {
  buttons: TabButtonType[];
  selectedTab: number;
  setSelectedTab: (index: number) => void;
};

const icons = {
  up: 'arrow-up-circle-outline',
  swap: 'swap-vertical-outline',
  down: 'arrow-down-circle-outline',
};

export function TransactionTypeButton({
  buttons,
  selectedTab,
  setSelectedTab,
}: Props) {
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const buttonWidth = dimensions.width / buttons.length || 0;
  const tabPositionX = useSharedValue(0);

  useEffect(() => {
    if (dimensions.width > 0 && buttons.length > 0) {
      tabPositionX.value = buttonWidth * selectedTab;
    }
  }, [dimensions, selectedTab, buttons.length, buttonWidth]);

  const onTabBarLayout = (e: LayoutChangeEvent) => {
    const {width} = e.nativeEvent.layout;
    const {height} = e.nativeEvent.layout;
    setDimensions({
      width,
      height,
    });
  };

  const handlePress = (index: number) => {
    setSelectedTab(index);
  };

  const onTabPress = (index: number) => {
    tabPositionX.value = withTiming(buttonWidth * index, {}, () => {
      scheduleOnRN(handlePress, index);
    });
  };

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: tabPositionX.value }],
  }));

  return (
    <Container>
      <AnimatedButton
        style={[
          animatedStyle,
          { width: buttonWidth - 10, height: dimensions.height - 10 },
        ]}
      />
      <ButtonsContainer onLayout={onTabBarLayout}>
        {buttons.map((button, index) => {
          let type: TransactionTypeProps;
          switch (index) {
            case 0:
              type = 'down';
              break;
            case 1:
              type = 'swap';
              break;
            case 2:
              type = 'up';
              break;
            default:
              type = 'down';
              break;
          }
          const isActive = selectedTab === index;

          return (
            <Button
              key={type}
              type={type}
              isActive={isActive}
              onPress={() => onTabPress(index)}
            >
              <Icon name={icons[type]} type={type} isActive={isActive} />
              <Title>{button.title}</Title>
            </Button>
          );
        })}
      </ButtonsContainer>
    </Container>
  );
}

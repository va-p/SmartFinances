import React from 'react';
import { StyleSheet } from 'react-native';

import { fireEvent, render } from '@testing-library/react-native';
import { ThemeProvider } from 'styled-components/native';

import lightTheme from '@themes/lightTheme';
import { CategorySelect } from '@screens/CategorySelect';
import { useCategoriesQuery } from '@hooks/useCategoriesQuery';
import { CategoryProps } from '@interfaces/categories';

jest.mock('@hooks/useCategoriesQuery', () => ({
  useCategoriesQuery: jest.fn(),
}));

const mockCategoriesQuery = useCategoriesQuery as jest.Mock;
const mockRefetchCategories = jest.fn();
const mockRegisterCategoryModal = { present: jest.fn(), dismiss: jest.fn() };
let mockRegisterCategoryModalProps: any;
let mockRegisterCategoryProps: any;

/* eslint-disable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */
jest.mock('@components/Modals/ModalView', () => {
  const React = require('react');
  const { View } = require('react-native');
  return {
    ModalView: (props: any) => {
      const { bottomSheetRef, children } = props;
      mockRegisterCategoryModalProps = props;
      React.useImperativeHandle(
        bottomSheetRef,
        () => mockRegisterCategoryModal,
        []
      );
      return <View>{children}</View>;
    },
  };
});
jest.mock('@screens/RegisterCategory', () => ({
  RegisterCategory: (props: any) => {
    mockRegisterCategoryProps = props;
    return null;
  },
}));
jest.mock('@components/CategoryListItemRegisterTransaction', () => {
  const React = require('react');
  const { Text, TouchableOpacity } = require('react-native');
  return {
    CategoryListItemRegisterTransaction: ({ data, onPress }: any) => (
      <TouchableOpacity onPress={onPress}>
        <Text>{data.name}</Text>
      </TouchableOpacity>
    ),
  };
});
/* eslint-enable @typescript-eslint/no-var-requires, @typescript-eslint/no-shadow */

const category: CategoryProps = {
  id: 'cat-1',
  name: 'Transporte',
  icon: { id: 'icon-1', name: 'car' },
  color: { id: 'color-1', color_code: '#FFAA29' },
};

function renderSelect(data: CategoryProps[] = [category]) {
  mockCategoriesQuery.mockReturnValue({
    data,
    isLoading: false,
    isError: false,
    refetch: mockRefetchCategories,
  });
  const setCategory = jest.fn();
  const closeSelectCategory = jest.fn();
  const screen = render(
    <ThemeProvider theme={lightTheme}>
      <CategorySelect
        categorySelected={{ ...category, id: '' }}
        setCategory={setCategory}
        closeSelectCategory={closeSelectCategory}
      />
    </ThemeProvider>
  );
  return { screen, setCategory, closeSelectCategory };
}

beforeEach(() => {
  jest.clearAllMocks();
  mockRegisterCategoryModalProps = undefined;
  mockRegisterCategoryProps = undefined;
});

describe('CategorySelect creation shortcut (SCR-02/04/06)', () => {
  it('opens creation from a 16px empty-list footer and returns to a refreshed selection', () => {
    const { screen, closeSelectCategory } = renderSelect([]);

    expect(
      screen.getByText(
        'Nenhuma categoria criada ainda. Crie categorias para adicioná-las às transações.'
      )
    ).toBeTruthy();
    expect(
      StyleSheet.flatten(
        screen.getByTestId('category-select-create-footer').props.style
      )
    ).toMatchObject({
      paddingBottom: 16,
      paddingLeft: 16,
      paddingRight: 16,
      paddingTop: 16,
    });

    fireEvent.press(screen.getByText('Criar Nova Categoria'));

    expect(mockRegisterCategoryModal.present).toHaveBeenCalledTimes(1);
    expect(mockRegisterCategoryModalProps).toMatchObject({
      title: 'Criar Nova Categoria',
    });
    expect(mockRegisterCategoryProps).toMatchObject({ id: '' });
    expect(closeSelectCategory).not.toHaveBeenCalled();

    mockRegisterCategoryProps.closeCategory();

    expect(mockRegisterCategoryModal.dismiss).toHaveBeenCalledTimes(1);
    expect(mockRefetchCategories).toHaveBeenCalledTimes(1);
    expect(closeSelectCategory).not.toHaveBeenCalled();
  });
});

describe('CategorySelect selection contract (SCR-08)', () => {
  it('keeps the existing selection and close callbacks', () => {
    const { screen, setCategory, closeSelectCategory } = renderSelect();

    fireEvent.press(screen.getByText(category.name));

    expect(setCategory).toHaveBeenCalledTimes(1);
    expect(setCategory).toHaveBeenCalledWith(category);
    expect(closeSelectCategory).toHaveBeenCalledTimes(1);
  });
});

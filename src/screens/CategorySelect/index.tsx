import React, { useRef, useState } from 'react';
import { Alert, RefreshControl } from 'react-native';
import { Container, Footer } from './styles';

import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { FlatList } from 'react-native-gesture-handler';

import { Load } from '@components/Button/components/Load';
import { Button } from '@components/Button';
import { ModalView } from '@components/Modals/ModalView';
import { ListEmptyComponent } from '@components/ListEmptyComponent';
import { CategoryListItemRegisterTransaction } from '@components/CategoryListItemRegisterTransaction';

import { CategoryProps } from '@interfaces/categories';

import { useCategoriesQuery } from '@hooks/useCategoriesQuery';

import { RegisterCategory } from '@screens/RegisterCategory';

type Props = {
  categorySelected: CategoryProps;
  setCategory: (category: CategoryProps) => void;
  closeSelectCategory: () => void;
};


function EmptyList() {
  return <ListEmptyComponent text='Nenhuma categoria criada ainda. Crie categorias para adicioná-las às transações.' />;
}
export function CategorySelect({
  categorySelected,
  setCategory,
  closeSelectCategory,
}: Props) {
  const [isManualRefreshing, setIsManualRefreshing] = useState(false);
  const registerCategoryBottomSheetRef = useRef<BottomSheetModal>(null);

  const {
    data: categories,
    isLoading,
    refetch,
    isError,
  } = useCategoriesQuery();

  async function handleRefresh() {
    setIsManualRefreshing(true);
    try {
      await refetch();
    } finally {
      setIsManualRefreshing(false);
    }
  }

  function handleCategorySelect(category: CategoryProps) {
    setCategory(category);
    closeSelectCategory();
  }

  function handleOpenRegisterCategoryModal() {
    registerCategoryBottomSheetRef.current?.present();
  }

  function handleCloseRegisterCategoryModal() {
    registerCategoryBottomSheetRef.current?.dismiss();
    refetch();
  }

  if (isLoading) {
    return <Load />;
  }

  if (isError) {
    Alert.alert(
      'Categorias',
      'Não foi possível buscar as categorias. Verifique sua conexão com a internet e tente novamente.'
    );
  }

  return (
    <Container>
      <FlatList
        data={categories}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item }) => (
          <CategoryListItemRegisterTransaction
            data={item}
            isChecked={categorySelected.id === item.id}
            onPress={() => handleCategorySelect(item)}
          />
        )}
        ListEmptyComponent={EmptyList}
        refreshControl={
          <RefreshControl
            refreshing={isManualRefreshing}
            onRefresh={() => handleRefresh()}
          />
        }
        numColumns={4}
        contentContainerStyle={{
          justifyContent: 'center',
          paddingTop: 12,
          paddingHorizontal: 12,
          paddingBottom: 16,
        }}
        style={{ flex: 1, width: '100%' }}
      />

      <Footer testID='category-select-create-footer'>
        <Button.Root onPress={() => handleOpenRegisterCategoryModal()}>
          <Button.Text text='Criar Nova Categoria' />
        </Button.Root>
      </Footer>

      <ModalView
        title='Criar Nova Categoria'
        bottomSheetRef={registerCategoryBottomSheetRef}
        enableContentPanningGesture={false}
        snapPoints={['90%']}
        closeModal={() => handleCloseRegisterCategoryModal()}
      >
        <RegisterCategory
          id=''
          closeCategory={() => handleCloseRegisterCategoryModal()}
        />
      </ModalView>
    </Container>
  );
}

import React, { useCallback } from 'react';

import { AccountSelect } from '@screens/AccountSelect';
import { useGoalAccountsSelected } from '@stores/goalAccountsSelected';
import { AccountProps } from '@interfaces/accounts';

/**
 * Multi-select of real accounts to link to a goal. Virtual reserve accounts
 * (isVirtual) never show up here — they are managed exclusively by the goals
 * flow (GOAL-26).
 */
export function GoalAccountSelect() {
  const goalAccountsSelected = useGoalAccountsSelected(
    (state) => state.goalAccountsSelected
  );
  const setGoalAccountsSelected = useGoalAccountsSelected(
    (state) => state.setGoalAccountsSelected
  );

  const handleToggleAccount = useCallback(
    (account: AccountProps) => {
      const alreadySelected = goalAccountsSelected.some(
        (item) => item.id === account.id
      );

      if (!alreadySelected) {
        setGoalAccountsSelected(goalAccountsSelected.concat(account));
      } else {
        setGoalAccountsSelected(
          goalAccountsSelected.filter((item) => item.id !== account.id)
        );
      }
    },
    [goalAccountsSelected, setGoalAccountsSelected]
  );

  const selectedAccountIds = goalAccountsSelected.map((account) => account.id);

  return (
    <AccountSelect
      selectedAccountIds={selectedAccountIds}
      setAccount={handleToggleAccount}
      closeOnSelect={false}
      emptyMessage='Nenhuma conta disponível. Crie contas antes de vinculá-las às suas metas.'
    />
  );
}
